package pl.kozka.gra;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.security.KeyFactory;
import java.security.spec.X509EncodedKeySpec;

public class MainActivity extends Activity {
    private static final String ADRES = "https://raw.githubusercontent.com/slomka456-source/K-zka/main/wydanie/";
    private static final long CZAS_STARTU = 45000;
    private static final int ZDJECIA = 7;
    private ValueCallback<Uri[]> wybor;
    private WebView web;
    private Updater upd;
    private volatile boolean ready;
    private boolean downloaded, interrupted;
    private long started, lastCheck;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable watchdog = new Runnable() { @Override public void run() { if (!ready && downloaded && upd != null) { upd.broken(); start(); } } };

    /** Zapis gry w pamięci aplikacji, niezależny od pamięci WebView. */
    public class Store {
        private final SharedPreferences p;
        Store(SharedPreferences p) { this.p = p; }
        @JavascriptInterface public void save(String s) { p.edit().putString("zapis", s).apply(); }
        @JavascriptInterface public void saveSlot(int n, String s) { p.edit().putString("reczny" + n, s).apply(); }
        @JavascriptInterface public String loadSlot(int n) { return p.getString("reczny" + n, "null"); }
        @JavascriptInterface public int version() { return upd == null ? 0 : upd.version(); }
        @JavascriptInterface public void checkNow() { look(true); }
        @JavascriptInterface public void install() { download(); }
        /** Otwiera stronę GitHuba w przeglądarce telefonu; innych adresów nie. */
        @JavascriptInterface public void otworz(String url) {
            if (url == null || !url.startsWith("https://github.com/")) return;
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { android.util.Log.i("Kozka", "przeglądarka: " + e); }
        }
        @JavascriptInterface public void ready() { ready = true; if (upd != null) { upd.ready(); if (upd.offerVersion() > upd.version()) tell(false); } }
        @JavascriptInterface public String load() { String s = p.getString("zapis", ""); return s.isEmpty() ? "null" : s; }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setBackgroundColor(0xFFFBECCB);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true); // potrzebne do zdjęć wybranych z galerii
        web.addJavascriptInterface(new Store(getSharedPreferences("kozka", MODE_PRIVATE)), "KozkaApp");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }
        });
        // wybór zdjęć do listu
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (wybor != null) wybor.onReceiveValue(null);
                wybor = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(Intent.createChooser(i, "Wybierz zdjęcie"), ZDJECIA); return true; } catch (Exception e) { wybor = null; return false; }
            }
        });
        setContentView(web, new ViewGroup.LayoutParams(-1, -1));
        try {
            int v = Integer.parseInt(new String(asset("wersja.txt"), "UTF-8").trim());
            upd = new Updater(new File(getFilesDir(), "wydania"), v, ADRES, KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(asset("klucz-publiczny.der"))));
        } catch (Exception e) { upd = null; }
        start();
        immersive();
    }

    @Override protected void onActivityResult(int kod, int wynik, Intent d) {
        if (kod != ZDJECIA) { super.onActivityResult(kod, wynik, d); return; }
        ValueCallback<Uri[]> cb = wybor; wybor = null;
        if (cb == null) return;
        Uri[] u = null;
        if (wynik == RESULT_OK && d != null) {
            if (d.getClipData() != null) { u = new Uri[d.getClipData().getItemCount()]; for (int i = 0; i < u.length; i++) u[i] = d.getClipData().getItemAt(i).getUri(); }
            else if (d.getData() != null) u = new Uri[] { d.getData() };
        }
        cb.onReceiveValue(u);
    }

    /** Uruchamia najnowszą sprawną wersję gry: pobraną albo wbudowaną. */
    private void start() {
        ready = false; downloaded = false;
        byte[] page = null;
        File f = upd == null ? null : upd.choose();
        if (f != null) try (InputStream in = new FileInputStream(f)) { page = Updater.read(in, Updater.MAX); downloaded = true; } catch (IOException e) { page = null; }
        if (page == null) page = asset("gra.html");
        String html;
        try { html = new String(page, "UTF-8"); } catch (IOException e) { throw new RuntimeException(e); }
        started = SystemClock.elapsedRealtime();
        web.loadDataWithBaseURL("https://kozka.app/", html, "text/html", "utf-8", null);
        h.removeCallbacks(watchdog); h.postDelayed(watchdog, CZAS_STARTU);
    }

    /** Sprawdza w tle, czy jest nowa wersja. Brak internetu niczego nie psuje. */
    private void check() {
        if (upd == null || lastCheck != 0 && SystemClock.elapsedRealtime() - lastCheck < 3600000) return;
        lastCheck = SystemClock.elapsedRealtime();
        look(false);
    }

    private void js(final String code) { h.post(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript(code, null); } }); }
    /** Pokazuje w grze pytanie o aktualizację razem z listą zmian. */
    private void tell(boolean manual) { js("window.kozkaOffer&&kozkaOffer(" + upd.offerVersion() + ",'" + upd.offerNotes() + "'," + manual + ")"); }

    private void look(final boolean manual) {
        if (upd == null) return;
        new Thread(new Runnable() { @Override public void run() {
            try { if (upd.check()) { if (ready) tell(manual); } else if (manual) js("window.kozkaUpdate&&kozkaUpdate('none')"); }
            catch (Exception e) { android.util.Log.i("Kozka", "aktualizacja: " + e); if (manual) js("window.kozkaUpdate&&kozkaUpdate('offline')"); }
        } }).start();
    }

    /** Gracz się zgodził: pobierz, sprawdź podpis i sumę, zapisz grę i uruchom nową wersję. */
    private void download() {
        if (upd == null) return;
        new Thread(new Runnable() { @Override public void run() {
            try { upd.install(); } catch (Exception e) { android.util.Log.i("Kozka", "pobieranie: " + e); js("window.kozkaUpdate&&kozkaUpdate('fail')"); return; }
            h.post(new Runnable() { @Override public void run() { if (web == null) return; web.evaluateJavascript("window.kozkaSave&&kozkaSave()", new ValueCallback<String>() { @Override public void onReceiveValue(String v) { start(); } }); } });
        } }).start();
    }

    private byte[] asset(String n) {
        try (InputStream in = getAssets().open(n)) { return Updater.read(in, Updater.MAX); } catch (IOException e) { throw new RuntimeException(e); }
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }
    @Override protected void onPause() { web.evaluateJavascript("window.kozkaSave&&kozkaSave()", null); web.onPause(); h.removeCallbacks(watchdog);
        if (!ready && downloaded && upd != null && SystemClock.elapsedRealtime() - started < CZAS_STARTU / 3) { upd.interrupted(); interrupted = true; }
        super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); check();
        if (!ready) { if (interrupted) { interrupted = false; start(); } else { h.removeCallbacks(watchdog); h.postDelayed(watchdog, CZAS_STARTU); } } }
    @Override protected void onDestroy() { h.removeCallbacks(watchdog); ((ViewGroup) web.getParent()).removeView(web); web.destroy(); web = null; super.onDestroy(); }

    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.kozkaBack&&kozkaBack())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }
}
