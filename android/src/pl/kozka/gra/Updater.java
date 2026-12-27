package pl.kozka.gra;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.util.Properties;

/**
 * Aktualizacje samej gry (jeden plik HTML), bez instalowania nowego APK.
 * Opis wydania (wersja.txt): numer, sha256, nazwa pliku, podpis RSA. Bez poprawnego podpisu nic nie jest przyjmowane.
 * Klasa nie używa Androida, więc da się ją testować na zwykłej Javie.
 */
public class Updater {
    static final int MAX = 24 << 20;
    private final File dir, stateFile;
    private final int bundled;
    private final String base;
    private final PublicKey key;
    private final Properties st = new Properties();

    public Updater(File dir, int bundled, String base, PublicKey key) {
        this.dir = dir; this.bundled = bundled; this.base = base; this.key = key; this.stateFile = new File(dir, "stan.properties");
        dir.mkdirs();
        try (InputStream in = new FileInputStream(stateFile)) { st.load(in); } catch (IOException | IllegalArgumentException e) { /* pierwszy start */ }
    }

    private int get(String k) { try { return Integer.parseInt(st.getProperty(k, "0")); } catch (NumberFormatException e) { return 0; } }
    private void put(String k, int v) { st.setProperty(k, "" + v); }
    private File file(int v) { return new File(dir, "gra-" + v + ".html"); }
    private boolean usable(int v) { return v > bundled && v != get("bad") && file(v).isFile(); }

    private void store() {
        File t = new File(dir, "stan.tmp");
        try (FileOutputStream o = new FileOutputStream(t)) { st.store(o, null); o.getFD().sync(); } catch (IOException e) { return; }
        t.renameTo(stateFile);
    }

    /** Wybiera wersję na ten start; null oznacza grę wbudowaną w APK. */
    public synchronized File choose() {
        int cur = get("cur"), next = get("pending");
        if (!usable(cur)) cur = 0;
        if (cur > 0 && get("tries") >= 2) { put("bad", cur); cur = usable(get("prev")) ? get("prev") : 0; put("tries", 0); }
        if (usable(next) && next > cur) { put("prev", cur); cur = next; put("tries", 0); }
        put("pending", 0); put("cur", cur);
        if (cur > 0) put("tries", get("tries") + 1);
        store();
        File[] all = dir.listFiles();
        if (all != null) for (File f : all) if (f.getName().startsWith("gra-") && !f.equals(file(cur)) && !f.equals(file(get("prev")))) f.delete();
        return cur > 0 ? file(cur) : null;
    }

    /** Gra narysowała się poprawnie. */
    public synchronized void ready() { put("tries", 0); store(); }
    /** Gracz wyszedł, zanim gra zdążyła się wczytać: to nie jest awaria. */
    public synchronized void interrupted() { put("tries", Math.max(0, get("tries") - 1)); store(); }
    /** Gra nie wstała w rozsądnym czasie: następny choose() cofnie wersję. */
    public synchronized void broken() { put("tries", 2); store(); }
    public synchronized int version() { return Math.max(bundled, get("cur")); }

    public static String message(int v, String sha, String name) { return "kozka-aktualizacja\n" + v + "\n" + sha + "\n" + name + "\n"; }

    /** Pobiera nowszą wersję, jeśli jest. Zwraca true, gdy czeka na następne uruchomienie. */
    public boolean check() throws Exception {
        String[] l = new String(fetch("wersja.txt?t=" + System.currentTimeMillis() / 60000, 8192), "UTF-8").trim().split("\\s+");
        if (l.length != 4) throw new IOException("zły opis wydania");
        int v = Integer.parseInt(l[0]);
        synchronized (this) { if (v <= version() || v <= get("bad") || v == get("pending") && file(v).isFile()) return false; }
        if (!l[2].matches("gra-[0-9]+\\.html")) throw new IOException("zła nazwa");
        Signature s = Signature.getInstance("SHA256withRSA"); s.initVerify(key); s.update(message(v, l[1], l[2]).getBytes("UTF-8"));
        if (!s.verify(unhex(l[3]))) throw new SecurityException("zły podpis");
        byte[] d = fetch(l[2], MAX);
        if (!hex(MessageDigest.getInstance("SHA-256").digest(d)).equals(l[1])) throw new SecurityException("zła suma pliku");
        File t = new File(dir, "pobierane.tmp");
        try (FileOutputStream o = new FileOutputStream(t)) { o.write(d); o.getFD().sync(); }
        synchronized (this) { if (!t.renameTo(file(v))) throw new IOException("zapis"); put("pending", v); store(); }
        return true;
    }

    private byte[] fetch(String name, int max) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(base + name).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            try (InputStream in = c.getInputStream()) { return read(in, max); }
        } finally { c.disconnect(); }
    }

    public static byte[] read(InputStream in, int max) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536];
        for (int r; (r = in.read(b)) > 0; ) { o.write(b, 0, r); if (o.size() > max) throw new IOException("za duży plik"); }
        return o.toByteArray();
    }
    static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x & 255)); return s.toString(); }
    public static byte[] unhex(String s) { byte[] b = new byte[s.length() / 2]; for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(s.substring(i * 2, i * 2 + 2), 16); return b; }
}
