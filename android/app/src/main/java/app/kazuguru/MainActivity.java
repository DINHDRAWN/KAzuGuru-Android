package app.kazuguru;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

/**
 * The KAzuGuru app. Android's back button works like in other apps: it closes an open sheet first,
 * then goes back one screen, and only on the first screen sends the app to the background (it
 * keeps running, so nothing is lost).
 */
public class MainActivity extends BridgeActivity {

    /** Closes an open sheet the way Escape does in the browser; true if there was one. */
    private static final String CLOSE_SHEET =
        "(function(){var d=document.querySelector('dialog[open]');if(!d)return false;" +
        "d.dispatchEvent(new Event('cancel',{cancelable:true}));return true;})()";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge().getWebView();
                webView.evaluateJavascript(CLOSE_SHEET, closed -> {
                    if ("true".equals(closed)) return;
                    if (webView.canGoBack()) webView.goBack();
                    else moveTaskToBack(true);
                });
            }
        });
    }
}
