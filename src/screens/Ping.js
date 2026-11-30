// Seals (internally "pings"): a stronger like with an optional note, shown as a Roman letter on parchment,
// closed with a gold wax seal that has a masquerade mask pressed into it.
// PingNote shows a Seal's note (in Likes and on their profile), PingSheet writes and sends one (from Discover or a profile).
import { useState } from 'react';
import { ActivityIndicator, Animated, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { C, F } from '../theme';
import { Icon } from '../icons';
import { T, tap } from '../ui';
import { Grabber, useSwipeDown } from '../sheet';

export const PING_NOTE_MAX = 140;
export const PINGS_PER_DAY = 3;

// A serif that every phone has, for the letter itself.
const SERIF = Platform.select({ ios: 'Georgia', default: 'serif' });
const INK = '#3B2414';
const INK_SOFT = '#7A5A3C';
const GOLD = '#FFD27A';
const WAX_GOLD = ['#F7DC8E', '#D4A447', '#8A6118'];

/** 29 Nov 2026 → "XXIX · XI · MMXXVI", the way a Roman would date a letter. */
export function romanDate(d = new Date()) {
  const roman = (n) => {
    const map = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
      [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
    ];
    let out = '';
    for (const [v, s] of map) {
      while (n >= v) {
        out += s;
        n -= v;
      }
    }
    return out;
  };
  return `${roman(d.getDate())} · ${roman(d.getMonth() + 1)} · ${roman(d.getFullYear())}`;
}

// A slightly lumpy circle, like wax pressed by hand. Same shape every time (no randomness).
function sealPath(r, cx, cy) {
  const n = 18;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + 0.07 * Math.sin(i * 2.3) + 0.04 * Math.cos(i * 5.1));
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  });
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    d += ` Q ${x1.toFixed(1)} ${y1.toFixed(1)} ${((x1 + x2) / 2).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)}`;
  }
  return d + ' Z';
}
const BLOB_SHADOW = sealPath(46, 51, 52);
const BLOB = sealPath(45, 50, 50);
// A masquerade mask with two eye holes, pressed into the wax (drawn in the wax's own colour, not printed on it).
const MASK =
  'M18 40 C25 44 30 37 40 37 C45 37 48 40 50 42 C52 40 55 37 60 37 C70 37 75 44 82 40 C81 52 73 61 61 60 C55 59.5 52 56 50 56 C48 56 45 59.5 39 60 C27 61 19 52 18 40 Z ' +
  'M33 49 C36 45 42 45 45 49 C42 52.5 36 52.5 33 49 Z M55 49 C58 45 64 45 67 49 C64 52.5 58 52.5 55 49 Z';

/** A gold wax seal with a mask pressed into it. */
export function WaxSeal({ size = 64, style }) {
  return (
    <View style={[{ width: size, height: size }, style]} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="sealWax" cx="36%" cy="32%" r="72%">
            <Stop offset="0" stopColor={WAX_GOLD[0]} />
            <Stop offset="0.45" stopColor={WAX_GOLD[1]} />
            <Stop offset="1" stopColor={WAX_GOLD[2]} />
          </RadialGradient>
          <RadialGradient id="sealPress" cx="50%" cy="50%" r="50%">
            <Stop offset="0.72" stopColor="#5A3E0C" stopOpacity="0" />
            <Stop offset="1" stopColor="#5A3E0C" stopOpacity="0.45" />
          </RadialGradient>
        </Defs>
        <Path d={BLOB_SHADOW} fill="#000000" opacity={0.28} />
        <Path d={BLOB} fill="url(#sealWax)" />
        <Circle cx={50} cy={50} r={33} fill="url(#sealPress)" />
        <Circle cx={50} cy={50} r={33} fill="none" stroke="#7A5512" strokeWidth={2} opacity={0.6} />
        <Circle cx={50} cy={50} r={30.5} fill="none" stroke="#FFF1C4" strokeWidth={0.9} opacity={0.6} />
        <Path d={MASK} fill="#FFF1C4" opacity={0.55} fillRule="evenodd" transform="translate(0.9 1.2)" />
        <Path d={MASK} fill="#9C6F1E" fillRule="evenodd" />
        <Path d="M26 31 Q34 21 46 19" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={3} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}

/** An envelope closed with a small gold seal: the Seal button's icon. */
function Envelope({ size = 22, color = GOLD }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={2.5} y={5.5} width={19} height={13.5} rx={2.5} stroke={color} strokeWidth={1.8} />
      <Path d="M3.5 7 L12 13.2 L20.5 7" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      <Circle cx={12} cy={13.6} r={2.6} fill="#E9B44C" stroke="#0E0C10" strokeWidth={1.2} />
    </Svg>
  );
}

/** Parchment: warm paper, darker burnt edges, a thin ruled border inside. */
function Parchment({ children, style, compact }) {
  const inset = compact ? 6 : 9;
  return (
    <View style={[styles.paperWrap, style]}>
      <LinearGradient colors={['#F6E9CC', '#EAD3A4', '#E3C690']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={[styles.paper, compact && { padding: 14 }]}>
        <View pointerEvents="none" style={[styles.rule, { top: inset, left: inset, right: inset, bottom: inset }]} />
        {children}
      </LinearGradient>
    </View>
  );
}

/**
 * A Seal's note as a Roman letter: "To Lotte," … "— Daan", dated in Roman numerals, wax seal in the corner.
 * compact: the small version in Likes.
 */
export function PingNote({ from, to, note, at, compact = false, style }) {
  const date = romanDate(at ? new Date(at) : new Date());
  if (compact) {
    return (
      <View style={[{ paddingTop: 10, paddingRight: 10 }, style]}>
        <Parchment compact>
          <T style={styles.kickerSmall}>SEALED FOR YOU</T>
          <T style={[styles.body, { fontSize: 13, lineHeight: 18, marginTop: 4 }]} numberOfLines={3}>
            {note ? `“${note}”` : `${from} really wants to meet you.`}
          </T>
        </Parchment>
        <WaxSeal size={40} style={{ position: 'absolute', top: 0, right: 0 }} />
      </View>
    );
  }
  return (
    <View style={[{ paddingTop: 14, paddingRight: 14 }, style]}>
      <Parchment>
        <T style={styles.kicker}>{date}</T>
        <T style={[styles.body, { marginTop: 12, fontStyle: 'italic' }]}>{to ? `To ${to},` : 'To you,'}</T>
        <T style={[styles.body, { marginTop: 8, fontSize: 18, lineHeight: 26 }]}>{note || `${from || 'Someone'} saw you tonight and really wants to meet you.`}</T>
        <T style={[styles.body, { marginTop: 12, textAlign: 'right', fontStyle: 'italic' }]}>— {from || 'Someone'}</T>
      </Parchment>
      <WaxSeal size={60} style={{ position: 'absolute', top: 0, right: 0 }} />
    </View>
  );
}

/**
 * Write and send a Seal. onSend(note) resolves when it went out (or throws to show an error).
 * left: Seals left today (null while loading). Close with the X, a tap above the sheet, or a swipe down.
 */
export function PingSheet({ visible, person, me, left, onClose, onSend }) {
  const insets = useSafeAreaInsets();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const close = () => {
    Keyboard.dismiss();
    onClose();
  };
  const swipe = useSwipeDown(close);
  if (!person) return null;
  const none = left === 0;
  const send = async () => {
    if (busy || none) return;
    tap();
    Keyboard.dismiss();
    setBusy(true);
    setErr('');
    try {
      await onSend(note.trim());
    } catch (e) {
      setErr(e?.code === 'ping_limit' ? `You’ve used your ${PINGS_PER_DAY} Seals for today. More tomorrow.` : 'That didn’t go out. Try again.');
      setBusy(false);
    }
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* the open space above the sheet closes it; it never shrinks under the status bar */}
        <Pressable accessibilityLabel="Close" onPress={close} style={{ flex: 1, minHeight: insets.top + 12 }} />
        <Animated.View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }, swipe.style]}>
          <View {...swipe.handlers}>
            <Grabber />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.display, fontSize: 21 }} numberOfLines={1}>
                  Send {person.name} a Seal
                </T>
                <T v="small" c={C.muted} style={{ marginTop: 2 }}>
                  Lands on top of their likes, with a push.
                </T>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={10} style={styles.closeBtn}>
                <Icon name="close" size={18} stroke={2.4} />
              </Pressable>
            </View>
          </View>

          <View style={{ marginTop: 14, paddingTop: 12, paddingRight: 12 }}>
            <Parchment>
              <T style={styles.kicker}>{romanDate()}</T>
              <T style={[styles.body, { marginTop: 10, fontStyle: 'italic' }]}>To {person.name},</T>
              <TextInput
                value={note}
                onChangeText={(t) => setNote(t.replace(/\n/g, ' ').slice(0, PING_NOTE_MAX))}
                placeholder="Write a line… (optional)"
                placeholderTextColor="rgba(59,36,20,0.45)"
                multiline
                maxLength={PING_NOTE_MAX}
                returnKeyType="done"
                submitBehavior="blurAndSubmit"
                blurOnSubmit
                accessibilityLabel={`Note to ${person.name}`}
                style={[styles.body, styles.input]}
              />
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <T style={[styles.kickerSmall, { flex: 1, letterSpacing: 0.5 }]}>
                  {note.length}/{PING_NOTE_MAX}
                </T>
                <T style={[styles.body, { fontStyle: 'italic' }]}>— {me?.name || 'Me'}</T>
              </View>
            </Parchment>
            <WaxSeal size={56} style={{ position: 'absolute', top: 0, right: 0 }} />
          </View>

          {err ? (
            <T v="small" c={C.red} style={{ marginTop: 10 }}>
              {err}
            </T>
          ) : null}

          <Pressable accessibilityRole="button" accessibilityState={{ disabled: none || busy }} onPress={send} style={({ pressed }) => [{ marginTop: 14 }, pressed && { transform: [{ scale: 0.98 }] }]}>
            <LinearGradient colors={none ? ['#3A3439', '#3A3439'] : WAX_GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sendBtn}>
              {busy ? <ActivityIndicator color={INK} /> : <Envelope size={22} color={none ? C.muted : INK} />}
              <T c={none ? C.muted : INK} style={{ fontFamily: F.semi, fontSize: 16 }}>
                {none ? 'No Seals left today' : note.trim() ? 'Seal and send' : 'Send Seal'}
              </T>
            </LinearGradient>
          </Pressable>
          <T v="small" c={C.muted} style={{ textAlign: 'center', marginTop: 8 }}>
            {left == null ? ' ' : `${left} of ${PINGS_PER_DAY} Seals left today`}
          </T>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** The Seal button between Pass and Like: an envelope with a gold seal, labelled so it's clear what it is. */
export function PingButton({ onPress, name }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Send ${name} a Seal, a note on top of their likes`} onPress={onPress} style={({ pressed }) => pressed && { transform: [{ scale: 0.94 }] }}>
      <LinearGradient colors={['#2A2216', '#17131A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sealBtn}>
        <Envelope size={22} />
        <T c={GOLD} style={styles.sealBtnLabel}>
          SEAL
        </T>
      </LinearGradient>
    </Pressable>
  );
}

/** A one-time hint above the Seal button: what a Seal is. Tap to dismiss. */
export function SealTip({ onClose }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="New: Seals. Send a note that lands on top of their likes. 3 a day. Tap to close." onPress={onClose} style={styles.tip}>
      <T style={[styles.body, { fontSize: 14, lineHeight: 19 }]}>
        <T style={[styles.body, { fontSize: 14, lineHeight: 19, fontWeight: '700' }]}>New: Seals. </T>
        Send a note that lands on top of their likes. {PINGS_PER_DAY} a day.
      </T>
      <View style={styles.tipArrow} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  paperWrap: { borderRadius: 6, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  paper: { borderRadius: 6, padding: 20, overflow: 'hidden' },
  rule: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(122,90,60,0.45)', borderRadius: 3 },
  kicker: { fontFamily: SERIF, color: INK_SOFT, fontSize: 11, letterSpacing: 3, textAlign: 'center' },
  kickerSmall: { fontFamily: SERIF, color: INK_SOFT, fontSize: 10, letterSpacing: 3 },
  body: { fontFamily: SERIF, color: INK, fontSize: 16, lineHeight: 23 },
  input: { marginTop: 4, minHeight: 56, maxHeight: 110, textAlignVertical: 'top', padding: 0, fontSize: 18, lineHeight: 25 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: '#141116', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, borderWidth: 1, borderColor: C.line },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.surf2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  sendBtn: { height: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  sealBtn: { width: 56, height: 56, borderRadius: 28, borderWidth: 1.5, borderColor: 'rgba(255,210,122,0.55)', alignItems: 'center', justifyContent: 'center' },
  sealBtnLabel: { fontFamily: F.bold, fontSize: 9, letterSpacing: 1, lineHeight: 11, marginTop: 1 },
  // Sits above the Seal button: bar is 14 bottom padding + 56 button; the button's centre is 112 from the left edge.
  tip: { position: 'absolute', bottom: 80, left: 16, width: 260, zIndex: 20, elevation: 8, backgroundColor: '#F6E9CC', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  tipArrow: { position: 'absolute', bottom: -6, left: 90, width: 12, height: 12, backgroundColor: '#F6E9CC', transform: [{ rotate: '45deg' }] },
});
