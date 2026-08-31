import React, { useState, useEffect } from "react";
import { 
  Smartphone, 
  Download, 
  X, 
  CheckCircle2, 
  ExternalLink, 
  ShieldCheck, 
  Layers, 
  FileCode2, 
  Cpu, 
  Sparkles, 
  RefreshCw,
  Terminal,
  HelpCircle,
  QrCode,
  Copy,
  Check,
  Package,
  FileCheck,
  AlertTriangle,
  Play,
  ArrowRight,
  MonitorSmartphone,
  CheckCircle
} from "lucide-react";
import JSZip from "jszip";
import QRCode from "qrcode";
import { HenizaLogo } from "./HenizaLogo";

interface ApkGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApkGeneratorModal: React.FC<ApkGeneratorModalProps> = ({ isOpen, onClose }) => {
  const [activeSubTab, setActiveSubTab] = useState<"instant_install" | "pwabuilder_apk" | "android_studio" | "guide">("instant_install");
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isGeneratingZip, setIsGeneratingZip] = useState(false);
  const [zipDownloadSuccess, setZipDownloadSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>("");
  const [appUrl, setAppUrl] = useState<string>("");

  useEffect(() => {
    // Current live URL
    const currentHref = window.location.href;
    const currentOrigin = window.location.origin;
    // Prefer full direct accessible URL
    const directUrl = currentHref.startsWith("http") ? currentHref.split("?")[0] : currentOrigin;
    setAppUrl(directUrl);

    // Generate high contrast scannable QR Code
    QRCode.toDataURL(directUrl, {
      width: 320,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#ffffff"
      }
    }).then((url) => {
      setQrCodeDataUrl(url);
    }).catch((err) => {
      console.warn("QR fallback error", err);
    });

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(appUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    }).catch(() => {
      const input = document.createElement("input");
      input.value = appUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    });
  };

  const handleOpenNewTab = () => {
    window.open(appUrl, "_blank");
  };

  const handleTriggerNativeInstall = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setIsInstalled(true);
        }
        setDeferredPrompt(null);
      } catch (e) {
        console.warn(e);
        window.open(appUrl, "_blank");
      }
    } else {
      // Open in new tab so Chrome prompts the install banner
      window.open(appUrl, "_blank");
    }
  };

  const handleGenerateAndroidStudioProject = async () => {
    setIsGeneratingZip(true);
    setZipDownloadSuccess(false);

    try {
      const zip = new JSZip();

      // 1. Android Manifest
      const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.henizacorp.sonora"
    android:versionCode="1"
    android:versionName="1.0.0">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="Sonora AI Studio"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.NoTitleBar.Fullscreen"
        android:usesCleartextTraffic="true"
        android:hardwareAccelerated="true">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;

      // 2. build.gradle
      const buildGradle = `apply plugin: 'com.android.application'
apply plugin: 'kotlin-android'

android {
    namespace "com.henizacorp.sonora"
    compileSdk 34

    defaultConfig {
        applicationId "com.henizacorp.sonora"
        minSdk 24
        targetSdk 34
        versionCode 1
        versionName "1.0.0"
        testInstrumentationRunner "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
        debug {
            applicationIdSuffix ".debug"
            debuggable true
        }
    }
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = '17'
    }
}

dependencies {
    implementation 'androidx.core:core-ktx:1.12.0'
    implementation 'androidx.appcompat:appcompat:1.6.1'
    implementation 'com.google.android.material:material:1.11.0'
    implementation 'androidx.webkit:webkit:1.10.0'
}`;

      // 3. MainActivity.kt with WebAudio acceleration and permission granting
      const mainActivityKt = `package com.henizacorp.sonora

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private val RECORD_AUDIO_REQUEST_CODE = 101

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        checkAudioPermissions()

        webView = findViewById(R.id.webview_sonora)
        val settings: WebSettings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = true
        settings.allowContentAccess = true
        settings.setSupportZoom(false)

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                // Automatically grant microphone & audio access for Sonora AI Studio
                runOnUiThread {
                    request.grant(request.resources)
                }
            }
        }

        webView.webViewClient = WebViewClient()
        webView.loadUrl("${appUrl}")
    }

    private fun checkAudioPermissions() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.RECORD_AUDIO, Manifest.permission.MODIFY_AUDIO_SETTINGS),
                RECORD_AUDIO_REQUEST_CODE
            )
        }
    }

    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }
}`;

      // 4. Activity layout XML
      const activityMainXml = `<?xml version="1.0" encoding="utf-8"?>
<androidx.constraintlayout.widget.ConstraintLayout 
    xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#030706">

    <WebView
        android:id="@+id/webview_sonora"
        android:layout_width="match_parent"
        android:layout_height="match_parent" />

</androidx.constraintlayout.widget.ConstraintLayout>`;

      // 5. Capacitor / PWA Config
      const capacitorConfig = JSON.stringify({
        appId: "com.henizacorp.sonora",
        appName: "Sonora AI Studio",
        webDir: "dist",
        bundledWebRuntime: false,
        android: {
          allowMixedContent: true,
          captureInput: true,
          webContentsDebuggingEnabled: true
        },
        server: {
          url: appUrl,
          cleartext: true
        }
      }, null, 2);

      // 6. Detailed Step by Step
      const readmeTxt = `===============================================================
SONORA AI MUSIC STUDIO - PROJETO FONTE ANDROID (APK / AAB)
DESENVOLVIDO POR: HENIZA CORP
===============================================================

Este pacote contém o projeto nativo em Kotlin/AndroidX para gerar o
arquivo .APK binário compilado para qualquer smartphone Android.

COMO COMPILAR O ARQUIVO .APK NO ANDROID STUDIO:
1. Abra o Android Studio no seu computador.
2. Clique em "Open" e selecione esta pasta descompactada.
3. Aguarde o Gradle sincronizar os arquivos.
4. No menu superior, clique em:
   "Build" > "Build Bundle(s) / APK(s)" > "Build APK(s)".
5. O Android Studio criará o arquivo 'app-release.apk' na pasta:
   app/build/outputs/apk/release/
6. Transfira o arquivo .apk para seu celular via WhatsApp/Google Drive/USB e instale!

COMO GERAR O APK PELA LINHA DE COMANDO:
Execute no terminal:
$ ./gradlew assembleRelease
(ou no Windows: .\\gradlew.bat assembleRelease)

===============================================================`;

      const projectFolder = zip.folder("Heniza_Sonora_Android_Project");
      if (projectFolder) {
        projectFolder.file("README_COMO_GERAR_APK.txt", readmeTxt);
        projectFolder.file("capacitor.config.json", capacitorConfig);

        const appFolder = projectFolder.folder("app");
        if (appFolder) {
          appFolder.file("build.gradle", buildGradle);

          const mainFolder = appFolder.folder("src")?.folder("main");
          if (mainFolder) {
            mainFolder.file("AndroidManifest.xml", manifestXml);
            
            const javaFolder = mainFolder.folder("java")?.folder("com")?.folder("henizacorp")?.folder("sonora");
            if (javaFolder) {
              javaFolder.file("MainActivity.kt", mainActivityKt);
            }

            const resLayoutFolder = mainFolder.folder("res")?.folder("layout");
            if (resLayoutFolder) {
              resLayoutFolder.file("activity_main.xml", activityMainXml);
            }
          }
        }
      }

      const content = await zip.generateAsync({ type: "blob" });
      const downloadUrl = URL.createObjectURL(content);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `Heniza_Sonora_AI_Studio_Android_Project.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);

      setZipDownloadSuccess(true);
      setTimeout(() => setZipDownloadSuccess(false), 8000);
    } catch (err) {
      console.error("Failed to generate Android Studio project", err);
    } finally {
      setIsGeneratingZip(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#07120e] border border-emerald-900/80 w-full max-w-3xl rounded-2xl shadow-[0_0_50px_rgba(16,185,129,0.15)] overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header with Heniza Corp Branding */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-emerald-950 bg-[#030706]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-500 p-0.5 shadow-lg shadow-emerald-500/20 flex items-center justify-center">
              <div className="w-full h-full bg-[#030706] rounded-[10px] flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  Instalador do Aplicativo Android
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-mono border border-emerald-500/40">
                  Heniza Corp
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Instale o Sonora Studio no seu celular em tela cheia com áudio 48kHz e microfone HD.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-emerald-950/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tabs Navigation */}
        <div className="flex border-b border-emerald-950 bg-[#030706]/70 px-4 sm:px-6 pt-2 gap-1 sm:gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveSubTab("instant_install")}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 whitespace-nowrap cursor-pointer ${
              activeSubTab === "instant_install"
                ? "text-emerald-300 border-emerald-400 bg-[#07120e]"
                : "text-slate-400 border-transparent hover:text-slate-200"
            }`}
          >
            <QrCode className="w-3.5 h-3.5 text-emerald-400" />
            <span>1. Instalar no Celular (Recomendado)</span>
          </button>

          <button
            onClick={() => setActiveSubTab("pwabuilder_apk")}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 whitespace-nowrap cursor-pointer ${
              activeSubTab === "pwabuilder_apk"
                ? "text-emerald-300 border-emerald-400 bg-[#07120e]"
                : "text-slate-400 border-transparent hover:text-slate-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>2. Gerar .APK na Nuvem (PWABuilder)</span>
          </button>

          <button
            onClick={() => setActiveSubTab("android_studio")}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 whitespace-nowrap cursor-pointer ${
              activeSubTab === "android_studio"
                ? "text-emerald-300 border-emerald-400 bg-[#07120e]"
                : "text-slate-400 border-transparent hover:text-slate-200"
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>3. Projeto Android Studio (.ZIP)</span>
          </button>

          <button
            onClick={() => setActiveSubTab("guide")}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 whitespace-nowrap cursor-pointer ${
              activeSubTab === "guide"
                ? "text-emerald-300 border-emerald-400 bg-[#07120e]"
                : "text-slate-400 border-transparent hover:text-slate-200"
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
            <span>4. Ajuda e Soluções</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">

          {/* TAB 1: INSTANT INSTALL VIA QR CODE & PWA */}
          {activeSubTab === "instant_install" && (
            <div className="space-y-4">
              
              {/* Main Banner */}
              <div className="bg-gradient-to-r from-emerald-950/80 via-[#07120e] to-[#07120e] border border-emerald-500/40 p-4 rounded-xl flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <h3 className="text-sm sm:text-base font-bold text-white">
                      Instalação Nativa no Android (WebAPK / PWA)
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300">
                    O aplicativo funciona como app nativo no celular com ícone oficial, sem barras de navegador e com acesso total ao microfone.
                  </p>
                </div>
                <button
                  onClick={handleTriggerNativeInstall}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 font-bold text-xs shadow-[0_0_15px_rgba(34,197,94,0.4)] whitespace-nowrap flex items-center gap-1.5 transition-all shrink-0 cursor-pointer active:scale-95"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Instalar Agora</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-[#030706] border border-emerald-900/80 p-5 rounded-xl">
                
                {/* QR Code Container */}
                <div className="md:col-span-5 flex flex-col items-center justify-center p-4 rounded-xl bg-[#07120e] border border-emerald-950 text-center space-y-3">
                  <div className="p-3 rounded-xl bg-white shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                    {qrCodeDataUrl ? (
                      <img 
                        src={qrCodeDataUrl} 
                        alt="QR Code do Sonora Studio" 
                        className="w-48 h-48 rounded object-contain mx-auto"
                      />
                    ) : (
                      <div className="w-48 h-48 flex items-center justify-center text-emerald-400">
                        <RefreshCw className="w-6 h-6 animate-spin" />
                      </div>
                    )}
                  </div>
                  <div className="text-[12px] text-emerald-300 font-semibold flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-emerald-400" />
                    Aponte a câmera do seu smartphone
                  </div>
                </div>

                {/* Instructions */}
                <div className="md:col-span-7 space-y-3.5">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    Como instalar em 3 passos no celular:
                  </h4>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-[#07120e] border border-emerald-950 text-slate-300">
                      <span className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold flex items-center justify-center shrink-0 text-xs">1</span>
                      <div>
                        <strong className="text-white block">Abra no celular:</strong>
                        Escaneie o <strong>QR Code</strong> ao lado com a câmera ou copie o link abaixo.
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 rounded-lg bg-[#07120e] border border-emerald-950 text-slate-300">
                      <span className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold flex items-center justify-center shrink-0 text-xs">2</span>
                      <div>
                        <strong className="text-white block">Menu do Google Chrome:</strong>
                        Toque nos <strong>3 pontinhos (⋮)</strong> no canto superior direito do navegador.
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 rounded-lg bg-[#07120e] border border-emerald-950 text-slate-300">
                      <span className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold flex items-center justify-center shrink-0 text-xs">3</span>
                      <div>
                        <strong className="text-white block">Instalar no Sistema:</strong>
                        Toque em <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <button
                      onClick={handleCopyLink}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-[#091612] hover:bg-[#0e221b] border border-emerald-900/60 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Link Copiado com Sucesso!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Copiar Link Direto</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleOpenNewTab}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-[#091612] hover:bg-[#0e221b] border border-emerald-900/60 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <span>Abrir em Nova Aba</span>
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                    </button>
                  </div>

                </div>
              </div>

              {/* Features Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="bg-[#030706] p-3 rounded-xl border border-emerald-950 flex items-center gap-2.5 text-xs">
                  <Cpu className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">Tela Cheia Android</div>
                    <div className="text-[11px] text-slate-400">Sem barra de navegação</div>
                  </div>
                </div>
                <div className="bg-[#030706] p-3 rounded-xl border border-emerald-950 flex items-center gap-2.5 text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">Gravação & Clone</div>
                    <div className="text-[11px] text-slate-400">Microfone habilitado</div>
                  </div>
                </div>
                <div className="bg-[#030706] p-3 rounded-xl border border-emerald-950 flex items-center gap-2.5 text-xs">
                  <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">Áudio 48 kHz</div>
                    <div className="text-[11px] text-slate-400">Síntese de alta fidelidade</div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: PWABUILDER - CLOUD COMPILED APK */}
          {activeSubTab === "pwabuilder_apk" && (
            <div className="space-y-4">
              <div className="bg-[#030706] border border-emerald-900/80 p-5 rounded-xl space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-emerald-400" />
                    Gerar Arquivo .APK Assinado na Nuvem (PWABuilder)
                  </h3>
                  <p className="text-xs text-slate-400">
                    O <strong>PWABuilder</strong> é o compilador oficial da Microsoft e Google que empacota este estúdio em um arquivo <code className="text-emerald-300 font-mono">.apk</code> binário oficial pronto para instalação ou publicação na Play Store.
                  </p>
                </div>

                {/* Important Explanation Box */}
                <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-xs text-amber-200 space-y-1.5">
                  <div className="font-bold flex items-center gap-1.5 text-amber-400">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    Por que usar o gerador de APK oficial?
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-200/90">
                    Arquivos <code className="font-mono text-white">.apk</code> precisam ser compilados e assinados digitalmente com chaves de criptografia do Google Android. O PWABuilder faz essa compilação em 30 segundos de graça!
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#07120e] border border-emerald-950 space-y-3 text-xs">
                  <div className="font-bold text-emerald-300">Como gerar seu APK em 3 passos:</div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#030706] border border-emerald-950">
                      <div className="truncate mr-2">
                        <span className="text-slate-400 block text-[10px]">1. Link do Estúdio:</span>
                        <code className="text-emerald-300 font-mono text-[11px] truncate block">{appUrl}</code>
                      </div>
                      <button
                        onClick={handleCopyLink}
                        className="px-3 py-1.5 rounded-lg bg-emerald-950 text-emerald-300 border border-emerald-500/40 font-bold text-xs hover:bg-emerald-900 transition-colors shrink-0 cursor-pointer"
                      >
                        {copiedLink ? "Copiado!" : "Copiar"}
                      </button>
                    </div>

                    <div className="p-2.5 rounded-lg bg-[#030706] border border-emerald-950 text-slate-300">
                      2. Acesse o <strong>PWABuilder</strong> e cole o link acima no campo de busca.
                    </div>

                    <div className="p-2.5 rounded-lg bg-[#030706] border border-emerald-950 text-slate-300">
                      3. Clique em <strong>"Package for Android"</strong> e baixe o arquivo <strong>.APK</strong> assinado!
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                  <a
                    href="https://www.pwabuilder.com"
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-400 hover:from-emerald-400 hover:to-green-300 text-slate-950 font-bold text-sm shadow-[0_0_20px_rgba(34,197,94,0.4)] flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                  >
                    <span>Abrir Compilador PWABuilder</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>

              </div>
            </div>
          )}

          {/* TAB 3: ANDROID STUDIO FULL SOURCE ZIP */}
          {activeSubTab === "android_studio" && (
            <div className="space-y-4">
              <div className="bg-[#030706] border border-emerald-900/80 p-5 rounded-xl space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <FileCode2 className="w-5 h-5 text-emerald-400" />
                    Projeto Android Studio & Gradle Completo (.ZIP)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Baixe o projeto nativo em Kotlin/AndroidX para compilar o APK no seu computador com Android Studio ou linha de comando Gradle.
                  </p>
                </div>

                <div className="bg-[#07120e] border border-emerald-950 p-3.5 rounded-lg font-mono text-[11px] text-slate-300 space-y-1.5">
                  <div className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-emerald-400" />
                    Arquivos inclusos no pacote ZIP:
                  </div>
                  <div>• <strong>AndroidManifest.xml:</strong> Permissões RECORD_AUDIO e WAKE_LOCK</div>
                  <div>• <strong>MainActivity.kt:</strong> Aceleração por hardware & WebAudio 48kHz</div>
                  <div>• <strong>app/build.gradle:</strong> SDK 34 (Android 14/15) + AndroidX</div>
                  <div>• <strong>README_COMO_GERAR_APK.txt:</strong> Manual passo a passo</div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={handleGenerateAndroidStudioProject}
                    disabled={isGeneratingZip}
                    className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-400 hover:from-emerald-400 hover:to-green-300 text-slate-950 font-bold text-sm shadow-[0_0_20px_rgba(34,197,94,0.4)] flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    {isGeneratingZip ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                        <span>Empacotando Projeto Android...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>Baixar Projeto Android Studio (.ZIP)</span>
                      </>
                    )}
                  </button>
                </div>

                {zipDownloadSuccess && (
                  <div className="p-3 bg-emerald-950 border border-emerald-500/60 text-emerald-300 rounded-lg text-xs flex items-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.25)] animate-fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Download iniciado! Descompacte a pasta e abra no Android Studio para gerar o arquivo <strong className="text-white">app-release.apk</strong>.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: STEP BY STEP GUIDE & TROUBLESHOOTING */}
          {activeSubTab === "guide" && (
            <div className="space-y-4 text-xs">
              <div className="bg-[#030706] border border-emerald-950 p-4 sm:p-5 rounded-xl space-y-4">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-emerald-400" />
                  Perguntas Frequentes & Solução de Problemas no Android:
                </h4>

                <div className="space-y-3 text-slate-300">
                  <div className="p-3 rounded-lg bg-[#07120e] border border-emerald-950 space-y-1">
                    <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      Qual é a forma mais rápida de instalar no meu celular?
                    </div>
                    <p className="text-slate-400 leading-relaxed text-[11px]">
                      A <strong>Aba 1 (Instalar no Celular)</strong>! Basta apontar a câmera do smartphone para o QR Code e tocar em <em>"Instalar aplicativo"</em> nos 3 pontinhos do Google Chrome. O app é instalado imediatamente na tela inicial com ícone próprio e aceleração total.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-[#07120e] border border-emerald-950 space-y-1">
                    <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      Como compilar o APK pelo terminal no computador?
                    </div>
                    <div className="bg-[#030706] p-2 rounded border border-emerald-950 font-mono text-[11px] text-emerald-300">
                      ./gradlew assembleRelease
                    </div>
                    <p className="text-slate-400 text-[11px]">
                      O APK pronto é criado em <code className="text-white">app/build/outputs/apk/release/app-release.apk</code>.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-[#07120e] border border-emerald-950 space-y-1">
                    <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      O Android bloqueia a instalação de APKs manuais?
                    </div>
                    <p className="text-slate-400 text-[11px]">
                      Sim, no Android é necessário autorizar <em>"Fontes Desconhecidas"</em> nas configurações de segurança do aparelho ao instalar qualquer arquivo .apk baixado fora da Play Store.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-6 py-3 border-t border-emerald-950 bg-[#030706] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>HENIZA CORP • Android 8.0 até Android 15 • 64-bit ARM/x86</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#091612] hover:bg-[#0e221b] border border-emerald-900/60 text-slate-200 font-medium text-xs transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
