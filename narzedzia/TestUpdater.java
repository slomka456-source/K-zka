import com.sun.net.httpserver.*;
import java.io.File; import java.net.InetSocketAddress; import java.nio.file.*; import java.security.*; import java.util.*;
import pl.kozka.gra.Updater;

/** Test aktualizacji na zwykłej Javie: java -cp build/test TestUpdater */
public class TestUpdater {
    static Map<String, byte[]> www = new HashMap<>(); static KeyPair key; static int port;
    static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }
    static void release(int v, String body, KeyPair k) throws Exception { String n = "gra-" + v + ".html", sha = hex(MessageDigest.getInstance("SHA-256").digest(body.getBytes("UTF-8"))); Signature s = Signature.getInstance("SHA256withRSA"); s.initSign(k.getPrivate()); s.update(Updater.message(v, sha, n, "em1pYW55").getBytes("UTF-8")); www.put(n, body.getBytes("UTF-8")); www.put("wersja.txt", (v + "\n" + sha + "\n" + n + "\nem1pYW55\n" + hex(s.sign()) + "\n").getBytes("UTF-8")); }
    static Updater app(Path d, int bundled) { return new Updater(d.toFile(), bundled, "http://127.0.0.1:" + port + "/", key.getPublic()); }
    static String boot(Path d, int b, boolean ok) throws Exception { Updater u = app(d, b); File f = u.choose(); if (ok) u.ready(); return f == null ? "wbudowana" : new String(Files.readAllBytes(f.toPath()), "UTF-8"); }
    static String check(Path d, int b) { try { Updater u = app(d, b); boolean n = u.check(); if (n) u.install(); return "" + n; } catch (Exception e) { return e.getClass().getSimpleName(); } }
    static void eq(String what, String got, String want) { System.out.println((got.equals(want) ? "OK    " : "BŁĄD  ") + what + " -> " + got); if (!got.equals(want)) System.exit(1); }
    public static void main(String[] a) throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("RSA"); g.initialize(2048); key = g.generateKeyPair(); KeyPair obcy = g.generateKeyPair();
        HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0); port = s.getAddress().getPort(); s.createContext("/", x -> { byte[] b = www.get(x.getRequestURI().getPath().substring(1)); if (b == null) x.sendResponseHeaders(404, -1); else { x.sendResponseHeaders(200, b.length); x.getResponseBody().write(b); } x.close(); }); s.start();
        Path d = Files.createTempDirectory("kozka");
        eq("bez wydania", check(d, 1), "IOException"); eq("start bez sieci", boot(d, 1, true), "wbudowana");
        release(1, "v1", key); eq("ta sama wersja", check(d, 1), "false");
        release(2, "obca", obcy); eq("podpis obcej osoby", check(d, 1), "SecurityException"); eq("po ataku", boot(d, 1, true), "wbudowana");
        release(2, "v2", key); www.put("gra-2.html", "podmiana".getBytes()); eq("podmieniony plik", check(d, 1), "SecurityException");
        release(2, "v2", key); eq("prawdziwa nowa", check(d, 1), "true"); eq("nowa po restarcie", boot(d, 1, true), "v2"); eq("nic nowego", check(d, 1), "false");
        release(3, "odłożona", key); app(d, 1).check(); eq("bez zgody nic się nie zmienia", boot(d, 1, true), "v2");
        byte[] w = www.get("wersja.txt"); www.put("wersja.txt", new String(w, "UTF-8").replace("em1pYW55", "em1pYW56").getBytes("UTF-8")); eq("podmieniony opis zmian", check(d, 1), "SecurityException");
        release(3, "zepsuta", key); check(d, 1); eq("zepsuta, próba 1", boot(d, 1, false), "zepsuta"); eq("zepsuta, próba 2", boot(d, 1, false), "zepsuta"); eq("powrót do sprawnej", boot(d, 1, true), "v2"); eq("zepsutej nie pobiera znowu", check(d, 1), "false");
        release(4, "v4", key); eq("naprawiona", check(d, 1), "true"); eq("naprawiona działa", boot(d, 1, true), "v4");
        release(2, "stara", key); eq("cofnięcie wersji", check(d, 1), "false"); for (int i = 0; i < 4; i++) { Updater u = app(d, 1); u.choose(); u.interrupted(); } eq("szybkie wychodzenie to nie awaria", boot(d, 1, true), "v4");
        eq("nowszy APK wygrywa", boot(d, 5, true), "wbudowana"); s.stop(0); System.out.println("Wszystko działa."); System.exit(0);
    }
}
