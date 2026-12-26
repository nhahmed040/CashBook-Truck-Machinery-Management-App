package com.truckbook.fleet;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Looks for news about people while the app is closed: a request to connect, an accepted request, something shared
 * in this app. It only reads; the one thing it writes is users/&lt;me&gt;/told/&lt;phone&gt;, what this phone has shown,
 * because Construction PM, CallaaBook and TruckBook on one phone share the same people. Same file in the three apps
 * (only the package line differs). No Android classes here, so it can be tested on a computer.
 */
final class PeopleCheck {
    static final class Item {
        final String key, text;
        Item(String key, String text) { this.key = key; this.text = text; }
    }

    /** The sign-in is no longer valid (password changed, account removed): stop looking. */
    static final class SignedOut extends Exception { }

    String idToken = "";
    long expires = 0;
    String tokenUrl = "https://securetoken.googleapis.com/v1/token";
    private final JSONObject w;
    private final String phone;

    PeopleCheck(JSONObject watch, String phone) { this.w = watch; this.phone = phone; }

    List<Item> run() throws Exception {
        List<Item> out = new ArrayList<>();
        token();
        String uid = w.getString("uid"), app = w.getString("app"), some = w.optString("someone");
        JSONObject people = get("people/" + uid), reqs = get("preq/" + w.getString("email")),
                asked = get("users/" + uid + "/asked"), inbox = get("inbox/" + uid), told = get("users/" + uid + "/told/" + phone);
        Set<String> now = new HashSet<>();
        for (String u : keys(reqs)) {
            JSONObject r = reqs.optJSONObject(u);
            now.add("req_" + u);
            if (r != null) add(out, told, "req_" + u, w.getString("req").replace("{n}", name(r, some)));
        }
        for (String u : keys(people)) {
            JSONObject p = people.optJSONObject(u);
            if (p == null || !asked.has(p.optString("email").trim().toLowerCase(Locale.ROOT).replace('.', ','))) continue;
            now.add("acc_" + u);
            add(out, told, "acc_" + u, w.getString("acc").replace("{n}", name(p, some)));
        }
        for (String from : keys(inbox)) {
            JSONObject apps = inbox.optJSONObject(from);
            for (String a : keys(apps)) {
                JSONObject list = apps.optJSONObject(a);
                for (String id : keys(list)) {
                    now.add("got_" + id);
                    JSONObject it = list.optJSONObject(id), p = people.optJSONObject(from);
                    if (it != null && a.equals(app)) add(out, told, "got_" + id, w.getString("got").replace("{b}", p == null ? some : name(p, some)).replace("{n}", it.optString("n")));
                }
            }
        }
        for (String k : keys(told)) {      // over: the same person may ask, or share again, later
            if (!now.contains(k)) call("DELETE", "users/" + uid + "/told/" + phone + "/" + k, null, false);
        }
        List<Item> mine = new ArrayList<>();
        for (Item i : out) {               // whoever writes the mark first shows it: not three apps at once
            if (call("PUT", "users/" + uid + "/told/" + phone + "/" + i.key, "true", true) == 200) mine.add(i);
        }
        return mine;
    }

    private static void add(List<Item> out, JSONObject told, String key, String text) {
        if (!told.has(key)) out.add(new Item(key, text));
    }

    private static String name(JSONObject p, String some) {
        String n = p.optString("name").trim();
        if (n.isEmpty()) n = p.optString("email").trim();
        return n.isEmpty() ? some : n;
    }

    private static List<String> keys(JSONObject o) {
        List<String> l = new ArrayList<>();
        if (o != null) for (Iterator<String> i = o.keys(); i.hasNext(); ) l.add(i.next());
        return l;
    }

    private String last = "";

    private void token() throws Exception {
        if (!idToken.isEmpty() && System.currentTimeMillis() < expires) return;
        HttpURLConnection c = open(tokenUrl + "?key=" + enc(w.getString("key")), "POST");
        c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
        int code = send(c, "grant_type=refresh_token&refresh_token=" + enc(w.getString("refresh")));
        if (code == 400 || code == 403) throw new SignedOut();
        if (code != 200) throw new java.io.IOException("token " + code);
        JSONObject r = new JSONObject(last);
        idToken = r.getString("id_token");
        expires = System.currentTimeMillis() + r.optLong("expires_in", 3600) * 1000 - 120000;
    }

    /** What is at this address; an empty object when there is nothing, or when it may not be read. */
    private JSONObject get(String path) throws Exception {
        int code = call("GET", path, null, false);
        if (code == 401 || code == 403) return new JSONObject();
        if (code != 200) throw new java.io.IOException("read " + code);
        return last.trim().startsWith("{") ? new JSONObject(last) : new JSONObject();
    }

    private int call(String method, String path, String body, boolean onlyNew) throws Exception {
        StringBuilder p = new StringBuilder(w.getString("db"));
        for (String part : path.split("/")) p.append('/').append(enc(part));
        HttpURLConnection c = open(p + ".json?auth=" + enc(idToken), method);
        if (onlyNew) c.setRequestProperty("if-match", "null_etag");
        return send(c, body);
    }

    private static HttpURLConnection open(String url, String method) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setRequestMethod(method);
        c.setConnectTimeout(15000);
        c.setReadTimeout(15000);
        return c;
    }

    private int send(HttpURLConnection c, String body) throws Exception {
        try {
            if (body != null) {
                c.setDoOutput(true);
                try (OutputStream o = c.getOutputStream()) { o.write(body.getBytes(StandardCharsets.UTF_8)); }
            }
            int code = c.getResponseCode();
            InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            if (in != null) {
                byte[] buf = new byte[8192];
                for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n);
                in.close();
            }
            last = new String(b.toByteArray(), StandardCharsets.UTF_8);
            return code;
        } finally {
            c.disconnect();
        }
    }

    private static String enc(String s) throws Exception { return URLEncoder.encode(s, "UTF-8").replace("+", "%20"); }
}
