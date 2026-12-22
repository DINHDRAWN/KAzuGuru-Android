package app.kazuguru;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.content.FileProvider;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * The KAzuGuru app. Android's back button works like in other apps: it closes an open sheet first,
 * then goes back one screen, and only on the first screen sends the app to the background (it
 * keeps running, so nothing is lost).
 *
 * The WebView can neither print nor download, so exports (SPEC X1–X5) go through a small bridge:
 * Android's print service, which also saves PDFs, and the share sheet for files.
 */
public class MainActivity extends BridgeActivity {

    /** Closes the top open sheet the way Escape does in the browser; true if there was one. */
    private static final String CLOSE_SHEET =
        "(function(){var all=document.querySelectorAll('dialog[open]');var d=all[all.length-1];if(!d)return false;" +
        "d.dispatchEvent(new Event('cancel',{cancelable:true}));return true;})()";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getBridge().getWebView().addJavascriptInterface(new ExportBridge(), "KazuguruAndroid");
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

    /** Called from the app's JavaScript as window.KazuguruAndroid. Nothing here is logged. */
    private final class ExportBridge {

        /** Prints the page as it is; the app's print style sheet shows only the export. */
        @JavascriptInterface
        public void print(String title) {
            String name = title == null || title.trim().isEmpty() ? "KAzuGuru" : title.trim();
            runOnUiThread(() -> {
                WebView webView = getBridge().getWebView();
                PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                printManager.print(name, webView.createPrintDocumentAdapter(name), new PrintAttributes.Builder().build());
            });
        }

        /** Writes a text file to the app's cache and opens the share sheet (Save to Files, send). */
        @JavascriptInterface
        public boolean shareFile(String name, String mime, String content) {
            String safe = name == null ? "" : name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", " ").trim();
            if (safe.isEmpty()) safe = "KAzuGuru.txt";
            try {
                File folder = new File(getCacheDir(), "exports");
                if (!folder.isDirectory() && !folder.mkdirs()) return false;
                File file = new File(folder, safe);
                try (FileOutputStream out = new FileOutputStream(file)) {
                    out.write(content.getBytes(StandardCharsets.UTF_8));
                }
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", file);
                // Markdown as plain text, so notes apps are offered too.
                String type = "text/markdown".equals(mime) ? "text/plain" : mime;
                Intent send = new Intent(Intent.ACTION_SEND)
                    .setType(type)
                    .putExtra(Intent.EXTRA_STREAM, uri)
                    .putExtra(Intent.EXTRA_TITLE, safe)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                String title = safe;
                runOnUiThread(() -> startActivity(Intent.createChooser(send, title)));
                return true;
            } catch (IOException | IllegalArgumentException error) {
                return false;
            }
        }
    }
}
