package com.khorsamar.firerescue.v5;

import android.content.Context;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private WebView activePrintWebView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new AndroidPrintBridge(), "AndroidPrint");
        }
    }

    private class AndroidPrintBridge {
        @JavascriptInterface
        public boolean printHtml(final String html, final String jobTitle) {
            runOnUiThread(() -> {
                try {
                    final String safeTitle = (jobTitle != null && !jobTitle.trim().isEmpty())
                            ? jobTitle.trim()
                            : "Fire Rescue Command V5 Document";
                    final WebView printView = new WebView(MainActivity.this);
                    WebSettings ws = printView.getSettings();
                    ws.setJavaScriptEnabled(false);
                    ws.setAllowFileAccess(false);
                    ws.setAllowContentAccess(false);
                    ws.setBuiltInZoomControls(false);

                    printView.setWebViewClient(new WebViewClient() {
                        @Override
                        public void onPageFinished(WebView view, String url) {
                            PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                            if (pm != null) {
                                PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(safeTitle);
                                PrintAttributes attrs = new PrintAttributes.Builder()
                                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                        .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                                        .build();
                                pm.print(safeTitle, adapter, attrs);
                            }
                            activePrintWebView = view;
                        }
                    });

                    activePrintWebView = printView;
                    printView.loadDataWithBaseURL("https://localhost/", html, "text/html", "UTF-8", null);
                } catch (Exception ignored) {
                    // Handled gracefully on JS side if PrintService is unavailable
                }
            });
            return true;
        }
    }
}
