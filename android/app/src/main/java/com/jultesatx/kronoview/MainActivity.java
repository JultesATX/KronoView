package com.jultesatx.kronoview;

import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.os.BatteryManager;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/**
 * MainActivity - Base funcional en Java (API 26+) para KronoView Kiosk App.
 *
 * Incluye:
 * - Modo inmersivo total con deslizamiento temporal (transient system bars).
 * - Pantalla activa constante (FLAG_KEEP_SCREEN_ON).
 * - Configuración completa de WebView (JS, localStorage, caché, reproducción multimedia sin gesto).
 * - Fondo negro (#000000) para evitar destellos en transición nocturna.
 * - Puente JavaScript `window.KronoNative` (isNative, setBrightness, getBatteryLevel, openSystemSettings).
 * - Secciones preparadas para conectar futuros módulos (Home Assistant, Google Auth, Resumen de Sueño, Asistente de Voz Krono).
 */
public class MainActivity extends AppCompatActivity {

    private static final String KRONO_VIEW_URL = "https://jultesatx.github.io/KronoView/";
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Habilitar el modo inmersivo
        enableImmersiveMode();

        setContentView(R.layout.activity_main);

        // Inicializar WebView y puente JavaScript
        initWebView();

        // Configurar navegación nativa con el botón de retroceso
        setupBackNavigation();

        // Inicializar la estructura para futuros módulos nativos
        initFutureModules();
    }

    @Override
    protected void onResume() {
        super.onResume();
        enableImmersiveMode();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveMode();
        }
    }

    /**
     * Configura el modo inmersivo ocultando barras del sistema y permitiendo deslizamiento temporal.
     * Mantiene la pantalla encendida de forma constante.
     */
    private void enableImmersiveMode() {
        Window window = getWindow();
        if (window != null) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

            WindowInsetsControllerCompat controller =
                    WindowCompat.getInsetsController(window, window.getDecorView());
            if (controller != null) {
                controller.setSystemBarsBehavior(
                        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
                controller.hide(WindowInsetsCompat.Type.systemBars());
            }
        }
    }

    /**
     * Inicializa WebView con soporte de JS, almacenamiento local, caché y puente JS nativo.
     */
    private void initWebView() {
        webView = findViewById(R.id.webView);

        // Evita destellos blancos durante la carga inicial y transiciones nocturnas
        webView.setBackgroundColor(Color.BLACK);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);

        // Mantiene la navegación web dentro del contenedor nativo
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                view.loadUrl(url);
                return true;
            }
        });

        // Concede automáticamente permisos de audio/cámara a la web si son solicitados (modo Kiosk)
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        request.grant(request.getResources());
                    }
                });
            }
        });

        // Inyectar la interfaz de puente nativo `window.KronoNative`
        webView.addJavascriptInterface(new KronoNativeInterface(this), "KronoNative");

        // Cargar la aplicación web KronoView
        webView.loadUrl(KRONO_VIEW_URL);
    }

    /**
     * Maneja la navegación hacia atrás dentro del historial de la WebView.
     */
    private void setupBackNavigation() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });
    }

    /**
     * Puntos de extensión estructurados para futuros módulos nativos de KronoView.
     */
    private void initFutureModules() {
        // TODO: Módulo Home Assistant (Conexión WebSocket / REST API local con usesCleartextTraffic)
        // TODO: Módulo Google Login (Google SignIn Client, obtención de Perfil, Nombre y Foto)
        // TODO: Módulo Resumen de Sueño (Integración de datos de salud / métricas)
        // TODO: Módulo Asistente de Voz Krono (Reconocimiento de voz nativo / SpeechRecognizer)
    }

    /**
     * Puente nativo expuesto a JavaScript bajo el namespace `window.KronoNative`.
     */
    public class KronoNativeInterface {

        private final Context context;

        public KronoNativeInterface(Context context) {
            this.context = context;
        }

        /**
         * Permite a la app web saber si se está ejecutando dentro del contenedor nativo.
         * @return true indicando entorno nativo.
         */
        @JavascriptInterface
        public boolean isNative() {
            return true;
        }

        /**
         * Ajusta el brillo de pantalla del dispositivo.
         * @param brightness Valor entre 0.0f (mínimo) y 1.0f (máximo).
         */
        @JavascriptInterface
        public void setBrightness(final float brightness) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        WindowManager.LayoutParams layoutParams = getWindow().getAttributes();
                        float clamped = Math.max(0.01f, Math.min(1.0f, brightness));
                        layoutParams.screenBrightness = clamped;
                        getWindow().setAttributes(layoutParams);
                    } catch (Exception e) {
                        e.printStackTrace();
                    }
                }
            });
        }

        /**
         * Lee el nivel actual de batería.
         * @return Porcentaje de batería como float (0.0 a 100.0) o -1.0f si no está disponible.
         */
        @JavascriptInterface
        public float getBatteryLevel() {
            try {
                IntentFilter filter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
                Intent batteryStatus = context.registerReceiver(null, filter);
                if (batteryStatus != null) {
                    int level = batteryStatus.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                    int scale = batteryStatus.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
                    if (level != -1 && scale != -1) {
                        return ((float) level / (float) scale) * 100.0f;
                    }
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
            return -1.0f;
        }

        /**
         * Abre los ajustes del sistema como salida segura.
         */
        @JavascriptInterface
        public void openSystemSettings() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent intent = new Intent(Settings.ACTION_SETTINGS);
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        context.startActivity(intent);
                    } catch (Exception e) {
                        e.printStackTrace();
                    }
                }
            });
        }
    }
}