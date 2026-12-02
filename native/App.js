import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  BackHandler,
  Linking,
  SafeAreaView,
  Platform,
  NativeModules,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';

// Dynamically match the Expo Metro host IP (works across Wi-Fi/hotspot IP changes)
function getDevServerHost() {
  const scriptURL = NativeModules.SourceCode?.scriptURL;
  if (scriptURL) {
    const match = scriptURL.match(/^https?:\/\/([^:/]+)/);
    if (match && match[1]) return match[1];
  }
  return '10.63.202.134';
}

// Development server on local Wi-Fi vs Production (Vercel)
// Development builds (__DEV__ and not production variant) load the local Vite server;
// standalone production releases always load https://prepmark.vercel.app.
const PROD_URL = 'https://prepmark.vercel.app';
const IS_PROD_VARIANT = process.env.EXPO_PUBLIC_APP_VARIANT === 'production';
const USE_LOCAL_DEV = typeof __DEV__ !== 'undefined' && __DEV__ && !IS_PROD_VARIANT;
const LOCAL_DEV_URL = USE_LOCAL_DEV ? `http://${getDevServerHost()}:5173` : PROD_URL;
const PREPMARK_URL = USE_LOCAL_DEV ? LOCAL_DEV_URL : PROD_URL;

// Injected JavaScript to ensure the AI chatbot assistant is freely draggable on mobile touch screens
// and fix mobile layout quirks (e.g. eliminating excess empty space in Quiz Management header)
const CHATBOT_DRAG_FIX_SCRIPT = `
(function() {
  function fixVoiceSettingsDOM() {
    try {
      // 1. Force 1-column layout on cards with 340px minmax
      document.querySelectorAll('div').forEach(el => {
        const s = el.getAttribute('style') || '';
        if (s.includes('340px') || s.includes('320px')) {
          el.style.setProperty('grid-template-columns', '1fr', 'important');
          el.style.setProperty('width', '100%', 'important');
        }
      });

      // 2. Direct style enforcement on text containing email
      const allDivs = document.getElementsByTagName('div');
      for (let i = 0; i < allDivs.length; i++) {
        const d = allDivs[i];
        const text = d.textContent || d.innerText || '';
        if (d.children.length === 0 && text.indexOf('@') !== -1) {
          d.style.setProperty('max-width', '130px', 'important');
          d.style.setProperty('overflow', 'hidden', 'important');
          d.style.setProperty('text-overflow', 'ellipsis', 'important');
          d.style.setProperty('white-space', 'nowrap', 'important');
          d.style.setProperty('display', 'block', 'important');

          if (d.parentElement) {
            d.parentElement.style.setProperty('max-width', '140px', 'important');
            d.parentElement.style.setProperty('overflow', 'hidden', 'important');
            d.parentElement.style.setProperty('min-width', '0', 'important');
            d.parentElement.style.setProperty('flex', '1 1 auto', 'important');
          }
        }
        if (text.indexOf('Android') !== -1 || text.indexOf('Web App') !== -1) {
          d.style.setProperty('flex-shrink', '0', 'important');
          if (d.parentElement) {
            d.parentElement.style.setProperty('flex-shrink', '0', 'important');
          }
        }
      }

      // 3. Question Bank flip card contrast
      const isDark = document.documentElement.classList.contains('dark') ||
                     document.body.classList.contains('dark-mode') ||
                     document.documentElement.getAttribute('data-theme') === 'dark';
      const activeBg = isDark ? '#ffffff' : '#111111';
      const activeFg = isDark ? '#000000' : '#ffffff';
      const badgeBg = isDark ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.25)';

      document.querySelectorAll('.qb-flip-front').forEach(el => {
        el.style.setProperty('background-color', activeBg, 'important');
        el.style.setProperty('color', activeFg, 'important');
        el.style.setProperty('border-color', activeBg, 'important');
        el.querySelectorAll('*').forEach(c => {
          c.style.setProperty('color', activeFg, 'important');
          c.style.setProperty('stroke', activeFg, 'important');
        });
        const badge = el.querySelector('span:last-child');
        if (badge && badge.textContent && !isNaN(badge.textContent.trim())) {
          badge.style.setProperty('background-color', badgeBg, 'important');
          badge.style.setProperty('color', activeFg, 'important');
        }
      });
      document.querySelectorAll('.qb-flip-card.flipped .qb-flip-back').forEach(el => {
        const s = el.getAttribute('style') || '';
        if (!s.includes('EF4444') && !s.includes('red')) {
          el.style.setProperty('background-color', activeBg, 'important');
          el.style.setProperty('color', activeFg, 'important');
          el.style.setProperty('border-color', activeBg, 'important');
          el.querySelectorAll('*').forEach(c => {
            c.style.setProperty('color', activeFg, 'important');
            c.style.setProperty('stroke', activeFg, 'important');
          });
        }
      });
      document.querySelectorAll('.folder').forEach((f, idx) => {
        const c = (idx % 3 === 0) ? '#6366F1' : (idx % 3 === 1) ? '#3B82F6' : '#22C55E';
        const cb = (idx % 3 === 0) ? '#4F46E5' : (idx % 3 === 1) ? '#2563EB' : '#16A34A';
        f.style.setProperty('--folder-color', c, 'important');
        f.style.setProperty('--folder-back-color', cb, 'important');
      });
    } catch (e) {}
  }

  // 1. Inject global CSS fixes for mobile responsiveness
  function injectMobileLayoutFixes() {
    fixVoiceSettingsDOM();
    let style = document.getElementById('prepmark-mobile-fixes');
    if (!style) {
      style = document.createElement('style');
      style.id = 'prepmark-mobile-fixes';
      (document.head || document.documentElement).appendChild(style);
    }
    style.innerHTML = \`
      /* 1. QUIZ MANAGEMENT: Eliminate 260px flex-basis dead space when header switches to column on mobile */
      .manage-quizzes-header-row > div:nth-child(1) {
        flex: 0 0 auto !important;
        height: auto !important;
        min-height: 0 !important;
      }
      .manage-quizzes-header-row {
        gap: 12px !important;
      }
      .manage-command-bar-card {
        padding: 14px !important;
        gap: 12px !important;
      }

      /* 2. VOICE SETTINGS: Clean horizontal touch scroll without scrollbars on navigation tabs */
      div[style*="overflowX: auto"],
      div[style*="overflow-x: auto"],
      .voice-settings-nav-tabs {
        scrollbar-width: none !important;
        -ms-overflow-style: none !important;
        -webkit-overflow-scrolling: touch !important;
      }
      div[style*="overflowX: auto"]::-webkit-scrollbar,
      div[style*="overflow-x: auto"]::-webkit-scrollbar,
      .voice-settings-nav-tabs::-webkit-scrollbar {
        display: none !important;
        width: 0 !important;
        height: 0 !important;
      }

      /* 3. VOICE SETTINGS: Break two-column 340px grid into responsive 1-column on mobile */
      div[style*="repeat(auto-fit, minmax(340px"],
      div[style*="repeat(auto-fit, minmax(320px"] {
        grid-template-columns: 1fr !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }

      /* 4. VOICE SETTINGS: Audience Mode Tabs (Single / Selected / All Enrolled) */
      div[style*="gridTemplateColumns: 1fr 1fr 1fr"],
      div[style*="grid-template-columns: 1fr 1fr 1fr"] {
        gap: 3px !important;
        padding: 3px !important;
        box-sizing: border-box !important;
        width: 100% !important;
      }
      div[style*="gridTemplateColumns: 1fr 1fr 1fr"] button,
      div[style*="grid-template-columns: 1fr 1fr 1fr"] button {
        padding: 7px 3px !important;
        font-size: 11px !important;
        min-width: 0 !important;
      }
      div[style*="gridTemplateColumns: 1fr 1fr 1fr"] button span,
      div[style*="grid-template-columns: 1fr 1fr 1fr"] button span {
        font-size: 11px !important;
        white-space: nowrap !important;
      }

      /* 5. VOICE SETTINGS: Student List Item Overflow & Badges */
      /* Suppress horizontal scroll on list container */
      div[style*="overflowY: auto"],
      div[style*="overflow-y: auto"] {
        overflow-x: hidden !important;
        box-sizing: border-box !important;
      }
      /* Prevent flex containers from blowing out intrinsic width */
      div[style*="display: flex"] > div,
      div[style*="display:flex"] > div {
        min-width: 0 !important;
      }
      /* Ensure student email truncates cleanly with ellipsis on mobile */
      div[style*="11px"],
      div[style*="11.5px"],
      div[style*="color: var(--text-muted)"],
      div[style*="color:var(--text-muted)"] {
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        max-width: 145px !important;
        display: block !important;
      }
      /* Ensure badge (e.g. Android FCM Ready) stays visible on right */
      span[style*="#10b981"],
      span[style*="#3b82f6"],
      span[style*="rgb(16, 185, 129)"] {
        flex-shrink: 0 !important;
        white-space: nowrap !important;
      }

      /* 6. QUESTION BANK: Dark & Light theme high-contrast toggle buttons */
      html.dark .qb-flip-front,
      [data-theme="dark"] .qb-flip-front,
      body.dark-mode .qb-flip-front,
      html.dark .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]),
      [data-theme="dark"] .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]),
      body.dark-mode .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]) {
        background-color: #ffffff !important;
        color: #000000 !important;
        border-color: #ffffff !important;
        box-shadow: 0 4px 12px rgba(255, 255, 255, 0.15) !important;
      }
      html.dark .qb-flip-front *,
      [data-theme="dark"] .qb-flip-front *,
      body.dark-mode .qb-flip-front *,
      html.dark .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]) *,
      [data-theme="dark"] .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]) *,
      body.dark-mode .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]) * {
        color: #000000 !important;
        stroke: #000000 !important;
      }
      html.dark .qb-flip-front span:last-child,
      [data-theme="dark"] .qb-flip-front span:last-child,
      body.dark-mode .qb-flip-front span:last-child {
        background-color: rgba(0, 0, 0, 0.15) !important;
        color: #000000 !important;
      }

      :root:not(.dark) .qb-flip-front,
      html:not(.dark) .qb-flip-front,
      body:not(.dark-mode) .qb-flip-front,
      :root:not(.dark) .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]),
      html:not(.dark) .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]),
      body:not(.dark-mode) .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]) {
        background-color: #111111 !important;
        color: #ffffff !important;
        border-color: #111111 !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
      }
      :root:not(.dark) .qb-flip-front *,
      html:not(.dark) .qb-flip-front *,
      body:not(.dark-mode) .qb-flip-front *,
      :root:not(.dark) .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]) *,
      html:not(.dark) .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]) *,
      body:not(.dark-mode) .qb-flip-card.flipped .qb-flip-back:not([style*="EF4444"]):not([style*="red"]) * {
        color: #ffffff !important;
        stroke: #ffffff !important;
      }
      :root:not(.dark) .qb-flip-front span:last-child,
      html:not(.dark) .qb-flip-front span:last-child,
      body:not(.dark-mode) .qb-flip-front span:last-child {
        background-color: rgba(255, 255, 255, 0.25) !important;
        color: #ffffff !important;
      }

      /* 7. QUESTION BANK: Colorful vibrant folders in dark/light mode */
      .folder {
        --folder-color: #6366F1 !important;
        --folder-back-color: #4F46E5 !important;
      }
      .practice-grid > div:nth-child(3n+1) .folder {
        --folder-color: #6366F1 !important;
        --folder-back-color: #4F46E5 !important;
      }
      .practice-grid > div:nth-child(3n+2) .folder {
        --folder-color: #3B82F6 !important;
        --folder-back-color: #2563EB !important;
      }
      .practice-grid > div:nth-child(3n+3) .folder {
        --folder-color: #22C55E !important;
        --folder-back-color: #16A34A !important;
      }
    \`;
    (document.head || document.documentElement).appendChild(style);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectMobileLayoutFixes);
  } else {
    injectMobileLayoutFixes();
  }

  function initDraggableChatbot() {
    injectMobileLayoutFixes();
    const container = document.querySelector('.admin-chatbot-container');
    if (!container) return;

    const fab = container.querySelector('.acb-fab') || container.querySelector('button');
    if (!fab) return;

    // If the web app itself handles pointer dragging, don't attach duplicate WebView listeners
    if (fab.dataset.reactDraggable === 'true') return;

    if (fab.dataset.dragBound === 'true') return;
    fab.dataset.dragBound = 'true';
    log('[Chatbot] Bound touch listeners to fab button');

    // 1. Restore saved position with !important to override CSS media query locks
    try {
      const saved = localStorage.getItem('chatbot_position');
      if (saved) {
        const pos = JSON.parse(saved);
        if (typeof pos.bottom === 'number' && typeof pos.right === 'number') {
          container.style.setProperty('bottom', pos.bottom + 'px', 'important');
          container.style.setProperty('right', pos.right + 'px', 'important');
        }
      }
    } catch (e) {}

    // 2. Set touch-action none to disable native panning over the chatbot button
    container.style.setProperty('touch-action', 'none', 'important');
    fab.style.setProperty('touch-action', 'none', 'important');

    let startX = 0;
    let startY = 0;
    let startRight = 0;
    let startBottom = 0;
    let isDragging = false;
    let hasMoved = false;

    function onTouchStart(e) {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;

      const rect = container.getBoundingClientRect();
      startRight = window.innerWidth - rect.right;
      startBottom = window.innerHeight - rect.bottom;

      isDragging = true;
      hasMoved = false;
    }

    function onTouchMove(e) {
      if (!isDragging || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (!hasMoved && Math.hypot(dx, dy) > 5) {
        hasMoved = true;
      }

      if (hasMoved) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();

        const btnWidth = container.offsetWidth || 50;
        const btnHeight = container.offsetHeight || 50;

        const maxRight = Math.max(0, window.innerWidth - btnWidth - 8);
        const maxBottom = Math.max(0, window.innerHeight - btnHeight - 8);

        const newRight = Math.max(8, Math.min(maxRight, startRight - dx));
        const newBottom = Math.max(8, Math.min(maxBottom, startBottom - dy));

        container.style.setProperty('right', newRight + 'px', 'important');
        container.style.setProperty('bottom', newBottom + 'px', 'important');

        try {
          localStorage.setItem('chatbot_position', JSON.stringify({ bottom: newBottom, right: newRight }));
        } catch (err) {}
      }
    }

    function onTouchEnd(e) {
      if (!isDragging) return;
      isDragging = false;

      if (hasMoved) {
        // Prevent click from triggering chat modal when dragging completes
        const captureClick = function(clickEv) {
          clickEv.stopPropagation();
          clickEv.preventDefault();
          window.removeEventListener('click', captureClick, true);
        };
        window.addEventListener('click', captureClick, true);
        setTimeout(function() {
          window.removeEventListener('click', captureClick, true);
        }, 300);
      }
    }

    fab.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: false });
    window.addEventListener('touchcancel', onTouchEnd, { passive: false });
  }

  // Initialize immediately and observe DOM for SPA dynamic views
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDraggableChatbot);
  } else {
    initDraggableChatbot();
  }

  const observer = new MutationObserver(function() {
    initDraggableChatbot();
    fixVoiceSettingsDOM();
  });
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  } else {
    window.addEventListener('DOMContentLoaded', function() {
      observer.observe(document.body, { childList: true, subtree: true });
    });
  }
  setInterval(fixVoiceSettingsDOM, 800);
})();
true;
`;

export default function App() {
  const webViewRef = useRef(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [loadError, setLoadError] = useState(null);

  // Handle Android hardware back button
  useEffect(() => {
    const onBackPress = () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true; // Prevent default app exit
      }
      return false; // Exit app or move to background
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backHandler.remove();
  }, [canGoBack]);

  // Handle navigation requests safely
  const handleShouldStartLoadWithRequest = useCallback((request) => {
    const url = request.url;

    // Allow internal PrepMark web app, backend, standard data/about protocols, and (in dev only) local dev servers
    if (
      url.startsWith(PREPMARK_URL) ||
      (USE_LOCAL_DEV &&
        (/^http:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+):5173/.test(url) ||
          url.startsWith('http://localhost:5173') ||
          url.startsWith('http://10.0.2.2:5173'))) ||
      url.startsWith('https://prepmark.vercel.app') ||
      url.startsWith('https://mocktestplatform.onrender.com') ||
      url.startsWith('data:') ||
      url.startsWith('about:') ||
      url.startsWith('blob:')
    ) {
      return true;
    }

    // Handle deep links (WhatsApp, phone, email, etc.)
    if (
      url.startsWith('tel:') ||
      url.startsWith('mailto:') ||
      url.startsWith('whatsapp:') ||
      url.startsWith('intent:')
    ) {
      Linking.openURL(url).catch((err) => {
        console.warn('Could not open external deep link:', err);
      });
      return false;
    }

    // Open external URLs (e.g. social share, docs, external links) in device default browser
    Linking.openURL(url).catch((err) => {
      console.warn('Could not open external URL:', err);
    });
    return false;
  }, []);

  // Custom loading indicator
  const renderLoading = () => (
    <View style={styles.loadingOverlay}>
      <View style={styles.logoBadge}>
        <Text style={styles.logoText}>P</Text>
      </View>
      <ActivityIndicator size="large" color="#6E3FF3" style={styles.spinner} />
      <Text style={styles.loadingTitle}>PrepMark</Text>
      <Text style={styles.loadingSubtitle}>Connecting to platform...</Text>
    </View>
  );

  // Custom error screen with retry
  const renderError = (errorDomain, errorCode, errorDesc) => (
    <View style={styles.errorContainer}>
      <View style={styles.errorCard}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>Connection Issue</Text>
        <Text style={styles.errorDesc}>
          {errorDesc || 'Unable to connect to PrepMark. Please check your internet connection.'}
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setLoadError(null);
            webViewRef.current?.reload();
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.retryButtonText}>Retry Connection</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" backgroundColor="#0F0F12" />
      <View style={styles.container}>
        <WebView
          ref={webViewRef}
          source={{ uri: PREPMARK_URL }}
          style={styles.webView}
          containerStyle={styles.webViewContainer}
          // Enable scripts and DOM storage for React/Vite single-page application
          javaScriptEnabled={true}
          domStorageEnabled={true}
          // Enable movable chatbot drag on mobile touch screens
          injectedJavaScriptBeforeContentLoaded={CHATBOT_DRAG_FIX_SCRIPT}
          injectedJavaScript={CHATBOT_DRAG_FIX_SCRIPT}
          // Preserve cookies and sessions
          sharedCookiesEnabled={true}
          thirdPartyCookiesEnabled={true}
          // History & gestures
          allowsBackForwardNavigationGestures={true}
          scalesPageToFit={true}
          onLoadEnd={() => {
            if (webViewRef.current) {
              webViewRef.current.injectJavaScript(CHATBOT_DRAG_FIX_SCRIPT);
            }
          }}
          // Loading & caching
          startInLoadingState={true}
          renderLoading={renderLoading}
          renderError={renderError}
          cacheEnabled={true}
          pullToRefreshEnabled={true}
          // Media handling
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          // Window handling
          setSupportMultipleWindows={false}
          // Navigation events
          onMessage={(event) => {
            console.log('[App WebView]', event.nativeEvent.data);
          }}
          onNavigationStateChange={(navState) => {
            setCanGoBack(navState.canGoBack);
          }}
          onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            setLoadError(nativeEvent.description || 'Failed to load website');
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F0F12',
    paddingTop: Platform.OS === 'android' ? 24 : 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#0F0F12',
  },
  webViewContainer: {
    flex: 1,
    backgroundColor: '#0F0F12',
  },
  webView: {
    flex: 1,
    backgroundColor: '#0F0F12',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0F0F12',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#6E3FF3',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    elevation: 8,
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: 'bold',
  },
  spinner: {
    marginBottom: 16,
  },
  loadingTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  loadingSubtitle: {
    color: '#9CA3AF',
    fontSize: 13,
  },
  errorContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0F0F12',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 10,
  },
  errorCard: {
    backgroundColor: '#18181D',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27272F',
  },
  errorIcon: {
    fontSize: 40,
    marginBottom: 16,
  },
  errorTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  errorDesc: {
    color: '#9CA3AF',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#6E3FF3',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
