package com.muminbook.app.files;

import android.app.Activity;
import android.content.Intent;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "DocumentExport")
public class DocumentExportPlugin extends Plugin {
    private static final int MAX_EXPORT_CHARS = 128 * 1024 * 1024;
    private static final int MAX_PRINT_CHARS = 2 * 1024 * 1024;

    private static boolean validName(String name) {
        return name != null && !name.trim().isEmpty() && name.length() <= 255
            && name.chars().noneMatch(character -> Character.isISOControl(character) || character == '/' || character == '\\');
    }

    @PluginMethod
    public void saveText(PluginCall call) {
        var name = call.getString("name", "Document.txt");
        var content = call.getString("content", "");
        if (!validName(name) || content.length() > MAX_EXPORT_CHARS) {
            call.reject("The export name or size exceeds the supported limit.");
            return;
        }
        startActivityForResult(call, new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE).setType(
                "application/json".equals(call.getString("mimeType")) ? "application/json" : "text/plain")
            .putExtra(Intent.EXTRA_TITLE, name), "saveTextResult");
    }

    @ActivityCallback
    private void saveTextResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        var uri = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        try (var stream = getContext().getContentResolver().openOutputStream(uri)) {
            if (stream == null) throw new IOException("Output unavailable");
            try (var writer = new OutputStreamWriter(stream, StandardCharsets.UTF_8)) {
                writer.write(call.getString("content", ""));
            }
            call.resolve(new JSObject().put("saved", true));
        } catch (IOException | SecurityException failure) {
            call.reject("Could not save the text file.");
        }
    }

    @PluginMethod
    public void printPdf(PluginCall call) {
        var name = call.getString("name", "Document");
        var html = call.getString("html", "");
        if (!validName(name) || html.length() > MAX_PRINT_CHARS) {
            call.reject("The print name or size exceeds the supported limit.");
            return;
        }
        getActivity().runOnUiThread(() -> {
            var preview = new WebView(getActivity());
            preview.getSettings().setBlockNetworkLoads(true);
            preview.getSettings().setJavaScriptEnabled(false);
            preview.getSettings().setAllowContentAccess(false);
            preview.getSettings().setAllowFileAccess(false);
            var printer = getActivity().getSystemService(PrintManager.class);
            if (printer == null) {
                preview.destroy();
                call.reject("Printing is unavailable on this device.");
                return;
            }
            preview.setWebViewClient(new WebViewClient() {
                private boolean started;

                @Override
                public void onPageFinished(WebView view, String url) {
                    if (started) return;
                    started = true;
                    var delegate = view.createPrintDocumentAdapter(name);
                    try {
                        printer.print(name, new PrintDocumentAdapter() {
                            @Override public void onStart() { delegate.onStart(); }
                            @Override public void onLayout(android.print.PrintAttributes oldAttributes,
                                android.print.PrintAttributes newAttributes, android.os.CancellationSignal cancellation,
                                LayoutResultCallback callback, android.os.Bundle extras) {
                                delegate.onLayout(oldAttributes, newAttributes, cancellation, callback, extras);
                            }
                            @Override public void onWrite(android.print.PageRange[] pages, android.os.ParcelFileDescriptor destination,
                                android.os.CancellationSignal cancellation, WriteResultCallback callback) {
                                delegate.onWrite(pages, destination, cancellation, callback);
                            }
                            @Override public void onFinish() {
                                delegate.onFinish();
                                view.destroy();
                            }
                        }, null);
                        call.resolve();
                    } catch (RuntimeException failure) {
                        view.destroy();
                        call.reject("Could not open the PDF print dialog.");
                    }
                }
            });
            preview.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
        });
    }
}
