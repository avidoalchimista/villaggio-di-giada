// Le ombre del villaggio, più belle senza pesare:
// - bordo morbido largo uguale da vicino e da lontano (12 assaggi a spirale, girati puntino per puntino:
//   niente scalini, e costa meno delle ombre "soft" di serie che ne facevano 16)
// - ombra colorata (blu-viola di giorno, come negli acquerelli) invece che grigia
// - ai bordi del riquadro delle ombre si sfuma, invece di tagliarsi di netto
// - l'ombra tonda sotto le cose resta come "appoggio" per terra, e si fa da parte quando c'è il sole
import * as THREE from 'three';
import { GRAFICA } from './effetti';
import { NUOVO } from './nuovo/stile';

/** Valori che la scena cambia con l'ora e col tempo (valgono solo mentre disegna il villaggio). */
export const OMBRE = {
  /** Colore per cui si moltiplica quello che sta in ombra (bianco = niente). */
  tinta: new THREE.Color(1, 1, 1),
  /** Quanto si vede l'ombra tonda d'appoggio (1 = piena, come dentro casa e nei minigiochi). */
  tonda: 1,
};

/** Da mettere nei materiali che ricevono ombra: uniform e colore dell'ombra (prima della nebbia). */
export const OMBRA_PARS_GLSL = 'uniform vec3 uTintaOmbra;\n';
/** `quanto`: 1 sul prato (dove l'ombra si legge), meno sulle cose (se no il lato in ombra di animali e alberi diventa cupo). */
export const ombraTintaGlsl = (quanto: number) => `gl_FragColor.rgb *= mix(mix(vec3(1.0), uTintaOmbra, ${quanto.toFixed(2)}), vec3(1.0), ombraSole);\n`;
export function uniformOmbra(shader: { uniforms: Record<string, THREE.IUniform> }) {
  shader.uniforms.uTintaOmbra = { value: OMBRE.tinta };
}

const SPIRALE = Array.from({ length: 12 }, (_, k) => {
  const r = Math.sqrt((k + 0.5) / 12), a = k * 2.39996323;
  return `vec2(${(Math.cos(a) * r).toFixed(5)}, ${(Math.sin(a) * r).toFixed(5)})`;
}).join(', ');

const MORBIDA = /* glsl */ `
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			// un giro diverso per ogni puntino dello schermo: il bordo viene sfumato e senza scalini
			float giro = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
			float cg = cos( giro ), sg = sin( giro );
			mat2 gira = mat2( cg, sg, -sg, cg ) * ( shadowRadius * texelSize.x );
			const vec2 spirale[ 12 ] = vec2[ 12 ]( ${SPIRALE} );
			shadow = 0.0;
			for ( int k = 0; k < 12; k ++ ) shadow += texture2DCompare( shadowMap, shadowCoord.xy + gira * spirale[ k ], shadowCoord.z );
			shadow = smoothstep( 0.0, 1.0, shadow * ( 1.0 / 12.0 ) );
			// al bordo del riquadro l'ombra sfuma via
			vec2 dalBordo = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
			shadow = mix( 1.0, shadow, smoothstep( 0.0, 0.07, min( dalBordo.x, dalBordo.y ) ) );
`;

/**
 * L'ombra come nella realtà (aspetto nuovo): netta dove la cosa tocca terra, sempre più sfumata allontanandosi.
 * Prima si cerca chi fa ombra qui intorno (se non c'è nessuno si finisce subito: al sole costa la metà),
 * poi il bordo si allarga secondo quanto è lontano. shadowRadius vale 11 cm nel mondo; la foto del sole è profonda 79 m.
 */
const VERA = /* glsl */ `
			vec2 palmo = vec2( shadowRadius ) / shadowMapSize;
			float giro = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
			float cg = cos( giro ), sg = sin( giro );
			mat2 gira = mat2( cg, sg, -sg, cg );
			const vec2 spirale[ 12 ] = vec2[ 12 ]( ${SPIRALE} );
			float somma = 0.0, quanti = 0.0;
			for ( int k = 0; k < 6; k ++ ) {
				float sopra = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + gira * spirale[ k * 2 ] * palmo.x * 2.2 ) );
				if ( sopra < shadowCoord.z - 0.0005 ) { // (4 cm: una superficie non fa ombra a se stessa)
					somma += sopra; quanti += 1.0; }
			}
			shadow = 1.0;
			if ( quanti > 0.0 ) {
				float alto = ( shadowCoord.z - somma / quanti ) * 79.0;
				float largo = clamp( 0.3 + alto * 0.4, 0.3, 1.4 ) * palmo.x;
				shadow = 0.0;
				for ( int k = 0; k < 12; k ++ ) shadow += texture2DCompare( shadowMap, shadowCoord.xy + gira * spirale[ k ] * largo, shadowCoord.z - 0.0003 );
				shadow = smoothstep( 0.0, 1.0, shadow * ( 1.0 / 12.0 ) );
			}
			vec2 dalBordo = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
			shadow = mix( 1.0, shadow, smoothstep( 0.0, 0.07, min( dalBordo.x, dalBordo.y ) ) );
`;

let fatto = false;
/** Cambia (una volta sola) il modo in cui three.js legge le ombre. Da chiamare prima di creare i materiali. */
export function preparaOmbre() {
  if (fatto) return;
  fatto = true;
  const c = THREE.ShaderChunk;
  const inizio = c.shadowmap_pars_fragment.indexOf('#if defined( SHADOWMAP_TYPE_PCF )');
  const fine = c.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (inizio < 0 || fine < 0) return; // three.js è cambiato: restano le ombre di serie
  let s = c.shadowmap_pars_fragment;
  s = s.slice(0, inizio) + '#if defined( SHADOWMAP_TYPE_PCF )\n' + (NUOVO.attivo && GRAFICA.piena ? VERA : MORBIDA) + '\n\t\t' + s.slice(fine);
  // quanta ombra del sole c'è in questo punto (1 = al sole): serve per colorarla
  s = 'float ombraSole = 1.0;\n' + s.replace(
    'return mix( 1.0, shadow, shadowIntensity );',
    'shadow = mix( 1.0, shadow, shadowIntensity );\n\t\tombraSole = min( ombraSole, shadow );\n\t\treturn shadow;',
  );
  c.shadowmap_pars_fragment = s;
}
