package com.truckbook.fleet;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/** An invite link was tapped (truckbook://join/...): hands it to the one main screen and disappears. The page asks before joining. */
public class JoinActivity extends Activity {
    static final String EXTRA = "join";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Uri u = getIntent() == null ? null : getIntent().getData();
        String s = u == null ? "" : u.toString();
        Intent open = new Intent(this, MainActivity.class);
        if (s.length() > 0 && s.length() < 1500) open.putExtra(EXTRA, s);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(open);
        finish();
    }
}
