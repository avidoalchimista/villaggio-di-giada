package it.villaggiodigiada.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Il villaggio di Giada come app Android: apre il gioco pubblicato a tutto schermo.
 * Il gioco si aggiorna da solo dal sito e, dopo la prima apertura, funziona anche senza internet
 * (lo tiene in memoria il gioco stesso). I dati restano nell'app finché non la si disinstalla.
 */
public class MainActivity extends Activity {

    static final String SITO = "https://avidoalchimista.github.io/villaggio-di-giada/";
    /** Il gioco lo riconosce e non mostra la guida "installa l'icona". */
    static final String SEGNO = "VillaggioDiGiadaApp/1";

    static final int SCEGLI_FILE = 1;
    static final int SALVA_FILE = 2;

    WebView web;
    ValueCallback<Uri[]> sceltaInAttesa;
    String testoDaSalvare;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle stato) {
        super.onCreate(stato);
        web = new WebView(this);
        web.setBackgroundColor(0xFF2B3468);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " " + SEGNO);

        web.addJavascriptInterface(new Ponte(), "VillaggioApp");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String url = r.getUrl().toString();
                if (url.startsWith(SITO)) return false;
                // i link fuori dal gioco si aprono nel browser
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                } catch (ActivityNotFoundException ignored) {
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                // succede solo se il gioco non è mai stato aperto con internet: riprova da solo
                String perche = e.getErrorCode() + " " + e.getDescription();
                android.util.Log.w("Villaggio", "pagina non caricata: " + perche);
                v.loadDataWithBaseURL(null,
                        "<html><body style='margin:0;height:100vh;display:flex;align-items:center;justify-content:center;"
                                + "background:#2b3468;color:#fff;font:20px sans-serif;text-align:center;padding:24px;box-sizing:border-box'>"
                                + "<div>La prima volta il villaggio ha bisogno di internet.<br><br>"
                                + "<a style='color:#ffd77a' href='" + SITO + "'>Riprova</a>"
                                + "<p style='opacity:.35;font-size:11px;margin-top:40px'>" + android.text.TextUtils.htmlEncode(perche) + "</p></div>"
                                + "<script>setTimeout(function(){location.href='" + SITO + "'},5000)</script></body></html>",
                        "text/html", "utf-8", null);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (sceltaInAttesa != null) sceltaInAttesa.onReceiveValue(null);
                sceltaInAttesa = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(i, SCEGLI_FILE);
                } catch (ActivityNotFoundException e) {
                    sceltaInAttesa = null;
                    return false;
                }
                return true;
            }
        });

        if (stato != null) web.restoreState(stato);
        else web.loadUrl(SITO);
    }

    /** Quello che il gioco può chiedere all'app. */
    class Ponte {
        /** Copia di sicurezza: chiede a Giada dove salvarla. */
        @JavascriptInterface
        public void salva(String nome, String testo) {
            runOnUiThread(() -> {
                testoDaSalvare = testo;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, nome);
                try {
                    startActivityForResult(i, SALVA_FILE);
                } catch (ActivityNotFoundException e) {
                    testoDaSalvare = null;
                    Toast.makeText(MainActivity.this, "Non riesco a salvare la copia su questo telefono", Toast.LENGTH_LONG).show();
                }
            });
        }

        /** Vibrazione: un numero (millisecondi) o una lista [vibra, pausa, vibra, ...]. */
        @JavascriptInterface
        public void vibra(String json) {
            Vibrator vib = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (vib == null || !vib.hasVibrator()) return;
            try {
                long[] tempi;
                String t = json.trim();
                if (t.startsWith("[")) {
                    JSONArray a = new JSONArray(t);
                    tempi = new long[a.length() + 1];
                    tempi[0] = 0;
                    for (int k = 0; k < a.length(); k++) tempi[k + 1] = a.getLong(k);
                } else {
                    tempi = new long[]{0, Long.parseLong(t)};
                }
                if (tempi.length < 2) return;
                if (Build.VERSION.SDK_INT >= 26) vib.vibrate(VibrationEffect.createWaveform(tempi, -1));
                else vib.vibrate(tempi, -1);
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    protected void onActivityResult(int codice, int esito, Intent dati) {
        super.onActivityResult(codice, esito, dati);
        Uri uri = (esito == RESULT_OK && dati != null) ? dati.getData() : null;
        if (codice == SCEGLI_FILE && sceltaInAttesa != null) {
            sceltaInAttesa.onReceiveValue(uri != null ? new Uri[]{uri} : null);
            sceltaInAttesa = null;
        } else if (codice == SALVA_FILE) {
            String testo = testoDaSalvare;
            testoDaSalvare = null;
            if (uri == null || testo == null) return;
            try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                if (out == null) throw new Exception();
                out.write(testo.getBytes(StandardCharsets.UTF_8));
                Toast.makeText(this, "Copia salvata", Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, "Non sono riuscito a salvare la copia", Toast.LENGTH_LONG).show();
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else moveTaskToBack(true); // il gioco resta dov'era
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }
}
