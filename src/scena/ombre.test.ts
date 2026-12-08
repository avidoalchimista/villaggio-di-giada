import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { preparaOmbre } from './ombre';

describe('ombre', () => {
  it('cambia il modo di leggere le ombre di three.js (se three cambia, qui ce ne accorgiamo)', () => {
    preparaOmbre();
    const s = THREE.ShaderChunk.shadowmap_pars_fragment;
    expect(s).toContain('float ombraSole = 1.0;');
    expect(s).toContain('spirale[ 12 ]');
    expect(s).toContain('ombraSole = min( ombraSole, shadow );');
    expect(s).toContain('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  });
});
