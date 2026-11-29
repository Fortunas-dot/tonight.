// Profile fields (name, age, description, country, city) with a polished look, shared by
// onboarding step 1 and Me › Edit profile.
import { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MaskEditor } from './MaskEditor';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../theme';
import { Icon, Verified } from '../icons';
import { GradientButton, LiquidBg, Photo, T, Toggle, success, tap } from '../ui';
import { countryCode, searchCities, searchCountries } from '../countries';
import { DETAILS, MAX_TALK, MAX_TURN_ONS, PROMPTS } from '../data';
import { BoundaryPicker, IntentPicker, TalkPicker, TurnOnPicker } from './Pickers';

export const BIO_MAX = 300;
const STARTERS = ['Looking for ', 'My ideal night: ', 'Green flags: ', 'You should know: '];

/* ---------- building blocks ---------- */

/** A labelled input with an icon that lights up while you type. */
export function Field({ label, icon, value, onChangeText, placeholder, hint, multiline, max, keyboardType, maxLength, autoCapitalize = 'sentences', children }) {
  const [focus, setFocus] = useState(false);
  const near = max && value.length > max - 30;
  return (
    <View style={{ marginTop: 14 }}>
      <View style={styles.labelRow}>
        <T v="label" c={focus ? C.ink : C.muted}>
          {label}
        </T>
        {hint ? (
          <T v="small" c={C.faint}>
            {hint}
          </T>
        ) : null}
      </View>
      <View style={[styles.box, multiline && styles.boxMulti, focus && styles.boxFocus]}>
        {icon ? (
          <View style={[styles.boxIcon, multiline && { marginTop: 2 }]}>
            <Icon name={icon} size={18} color={focus ? C.pinkL : C.muted} />
          </View>
        ) : null}
        <TextInput
          value={value}
          onChangeText={(t) => onChangeText(max ? t.slice(0, max) : t)}
          placeholder={placeholder}
          placeholderTextColor={C.faint}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          multiline={multiline}
          keyboardType={keyboardType}
          maxLength={maxLength}
          autoCapitalize={autoCapitalize}
          selectionColor={C.pink}
          style={[styles.input, multiline && styles.inputMulti]}
          accessibilityLabel={label}
        />
        {value && focus && !multiline ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label}`} onPress={() => onChangeText('')} hitSlop={8} style={styles.clear}>
            <Icon name="close" size={12} color={C.ink} stroke={2.6} />
          </Pressable>
        ) : null}
        {max ? (
          <T v="small" c={near ? C.pinkL : C.faint} style={styles.counter}>
            {value.length}/{max}
          </T>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** A small titled block with an icon, used to group fields. */
export function Section({ icon, title, caption, children }) {
  return (
    <View style={styles.section}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <LinearGradient colors={['rgba(240,40,122,0.22)', 'rgba(59,123,255,0.18)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sectionIcon}>
          <Icon name={icon} size={17} color={C.ink} />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: F.display, fontSize: 17 }}>{title}</T>
          {caption ? (
            <T v="small" c={C.muted}>
              {caption}
            </T>
          ) : null}
        </View>
      </View>
      {children}
    </View>
  );
}

/**
 * A picker that only accepts a choice from its list (countries, or cities from the place search).
 * search(query) returns names or { name, region, country } objects; what you type is reverted unless you pick one.
 */
export function SearchSelect({ label, icon, value, onChange, placeholder, search, emptyHint, disabled, disabledHint }) {
  // Opens a full-screen search: the box sits at the top and the results right under it, so they are never hidden
  // behind the keyboard (an inline dropdown at the bottom of a long form always was).
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    const t = setTimeout(async () => {
      setBusy(true);
      const res = await search(query);
      if (alive) {
        setItems(res);
        setBusy(false);
      }
    }, 220);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [open, query, search]);

  const show = () => {
    if (disabled) return;
    tap();
    setQuery('');
    setItems([]);
    setOpen(true);
  };
  const close = () => {
    Keyboard.dismiss();
    setOpen(false);
  };
  const pick = (item) => {
    const name = typeof item === 'string' ? item : item.name;
    tap();
    close();
    onChange(name, item);
  };

  return (
    <View style={{ marginTop: 14 }}>
      <View style={styles.labelRow}>
        <T v="label" c={C.muted}>
          {label}
        </T>
        {value ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="check" size={12} color={C.green} stroke={2.6} />
            <T v="small" c={C.green}>
              Selected
            </T>
          </View>
        ) : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value || placeholder}`} onPress={show} disabled={disabled} style={[styles.box, disabled && { opacity: 0.45 }]}>
        <View style={styles.boxIcon}>
          <Icon name={icon} size={18} color={value ? C.pinkL : C.muted} />
        </View>
        <T style={[styles.input, { paddingVertical: 15 }]} c={value ? C.ink : C.faint} numberOfLines={1}>
          {value || (disabled ? disabledHint : placeholder)}
        </T>
        <Icon name="down" size={14} color={C.muted} stroke={2.2} />
      </Pressable>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
        <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'ios' ? 14 : insets.top + 8 }}>
          <View style={styles.sheetHead}>
            <T style={{ fontFamily: F.display, fontSize: 20 }}>{label}</T>
            <Pressable accessibilityRole="button" onPress={close} hitSlop={10}>
              <T v="label" c={C.pinkL}>
                Cancel
              </T>
            </Pressable>
          </View>
          <View style={[styles.box, styles.boxFocus, { marginHorizontal: 16 }]}>
            <View style={styles.boxIcon}>
              <Icon name="search" size={18} color={C.pinkL} />
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              autoFocus
              placeholder={placeholder}
              placeholderTextColor={C.faint}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="search"
              selectionColor={C.pink}
              style={styles.input}
              accessibilityLabel={`Search ${label}`}
            />
            {query ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label}`} onPress={() => setQuery('')} hitSlop={8} style={styles.clear}>
                <Icon name="close" size={12} color={C.ink} stroke={2.6} />
              </Pressable>
            ) : null}
          </View>
          <ScrollView
            style={{ flex: 1 }}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 24 }}
          >
            {busy && !items.length ? (
              <T v="small" c={C.muted} style={{ padding: 14 }}>
                Searching…
              </T>
            ) : items.length ? (
              items.map((it, i) => {
                const name = typeof it === 'string' ? it : it.name;
                const sub = typeof it === 'string' ? '' : [it.region, it.country].filter(Boolean).join(', ');
                const on = name === value;
                return (
                  <Pressable key={`${name}-${sub}-${i}`} accessibilityRole="button" onPress={() => pick(it)} style={[styles.option, i === items.length - 1 && { borderBottomWidth: 0 }]}>
                    <Icon name={icon} size={16} color={on ? C.pinkL : C.muted} />
                    <View style={{ flex: 1 }}>
                      <T style={{ fontFamily: on ? F.semi : F.medium }}>{name}</T>
                      {sub ? (
                        <T v="small" c={C.muted}>
                          {sub}
                        </T>
                      ) : null}
                    </View>
                    {on ? <Icon name="check" size={16} color={C.pinkL} stroke={2.4} /> : null}
                  </Pressable>
                );
              })
            ) : (
              <T v="small" c={C.muted} style={{ padding: 14 }}>
                {emptyHint}
              </T>
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function Starters({ bio, setBio }) {
  if (bio.trim().length > 40) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
      {STARTERS.map((s) => (
        <Pressable
          key={s}
          accessibilityRole="button"
          accessibilityLabel={`Start with: ${s.trim()}`}
          onPress={() => {
            tap();
            setBio((bio.trim() ? `${bio.trim()} ` : '') + s);
          }}
          style={styles.starter}
        >
          <Icon name="plus" size={12} color={C.pinkL} stroke={2.6} />
          <T v="small" c={C.ink2}>
            {s.replace(/[: ]+$/, '')}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

/** Description, country and city (used inside onboarding step 1). */
const NIGHT_MAX = 150;
const NIGHT_STARTERS = ['A drink first, then ', 'Candles, music and ', 'Somewhere new, then '];

export function ProfileFields({ bio, setBio, prompt = '', setPrompt, country, setCountry, city, setCity }) {
  const findCountries = useCallback(async (q) => searchCountries(q), []);
  const code = countryCode(country);
  const findCities = useCallback(async (q) => searchCities(q, code), [code]);
  return (
    <>
      <Section icon="pen" title="About you" caption="What should a match know first?">
        <Field label="Description" icon="chat" value={bio} onChangeText={setBio} placeholder="A few lines about you and what you're looking for" multiline max={BIO_MAX} />
        <Starters bio={bio} setBio={setBio} />
        {setPrompt ? (
          <>
            <Field label="My ideal night" icon="flame" value={prompt} onChangeText={setPrompt} placeholder="Describe your perfect night out (or in)" multiline max={NIGHT_MAX} />
            {prompt.trim().length < 10 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {NIGHT_STARTERS.map((s) => (
                  <Pressable
                    key={s}
                    accessibilityRole="button"
                    accessibilityLabel={`Start with: ${s.trim()}`}
                    onPress={() => {
                      tap();
                      setPrompt(s);
                    }}
                    style={styles.starter}
                  >
                    <Icon name="plus" size={12} color={C.pinkL} stroke={2.6} />
                    <T v="small" c={C.ink2}>
                      {s.trim().replace(/,$/, '')}…
                    </T>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </>
        ) : null}
      </Section>
      <Section icon="globe" title="Where you are" caption="Only your city is shown, never your exact location.">
        <SearchSelect
          label="Country"
          icon="globe"
          value={country}
          onChange={(c) => {
            if (c !== country) setCity('');
            setCountry(c);
          }}
          placeholder="Search your country"
          search={findCountries}
          emptyHint="No country with that name."
        />
        <SearchSelect
          label="City"
          icon="pin"
          value={city}
          onChange={setCity}
          placeholder="Search your city"
          search={findCities}
          emptyHint="Type at least 2 letters of your city."
          disabled={!country}
          disabledHint="Pick your country first"
        />
      </Section>
    </>
  );
}


/* ---------- Height: typed exactly, in cm or feet and inches ---------- */

// Feet and inches where people measure that way (US, Liberia, Myanmar), cm everywhere else.
const usesFeet = () => {
  try {
    return /[-_](US|LR|MM)$/.test(Intl.DateTimeFormat().resolvedOptions().locale || '');
  } catch {
    return false;
  }
};
// Saved as "183 cm", or "5′11″ · 180 cm" so people who think in cm can read it too.
const heightText = (unit, cm, ft, inch) => {
  if (unit === 'cm') return `${cm} cm`;
  const total = Math.round((ft * 12 + inch) * 2.54);
  return `${ft}′${inch}″ · ${total} cm`;
};
function parseHeight(v) {
  const m = /^(\d)′(\d{1,2})″/.exec(v || '');
  if (m) return { unit: 'ft', ft: m[1], inch: m[2], cm: '' };
  const c = /^(\d{3}) cm$/.exec(v || '');
  if (c) return { unit: 'cm', cm: c[1], ft: '', inch: '' };
  return { unit: usesFeet() ? 'ft' : 'cm', cm: '', ft: '', inch: '' };
}

function HeightInput({ value, onChange }) {
  const start = parseHeight(value);
  const [unit, setUnit] = useState(start.unit);
  const [cm, setCm] = useState(start.cm);
  const [ft, setFt] = useState(start.ft);
  const [inch, setInch] = useState(start.inch);
  const digits = (t) => t.replace(/[^0-9]/g, '');
  const cmOk = Number(cm) >= 120 && Number(cm) <= 230;
  const ftOk = Number(ft) >= 4 && Number(ft) <= 7 && inch !== '' && Number(inch) <= 11;
  const ok = unit === 'cm' ? cmOk : ftOk;
  const save = () => {
    if (!ok) return;
    success();
    onChange(heightText(unit, Number(cm), Number(ft), Number(inch)));
  };
  return (
    <View style={{ paddingLeft: 46, paddingBottom: 12, gap: 10 }}>
      <View style={styles.unitRow}>
        {[
          ['cm', 'cm'],
          ['ft', 'ft · in'],
        ].map(([u, label]) => (
          <Pressable
            key={u}
            accessibilityRole="radio"
            accessibilityState={{ selected: unit === u }}
            onPress={() => {
              tap();
              setUnit(u);
            }}
            style={[styles.unitBtn, unit === u && styles.unitBtnOn]}
          >
            <T v="small" c={unit === u ? C.ink : C.muted} style={{ fontFamily: unit === u ? F.semi : F.medium }}>
              {label}
            </T>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {unit === 'cm' ? (
          <>
            <TextInput value={cm} onChangeText={(t) => setCm(digits(t).slice(0, 3))} placeholder="178" placeholderTextColor={C.faint} keyboardType="number-pad" maxLength={3} accessibilityLabel="Height in centimetres" style={styles.heightBox} />
            <T c={C.muted}>cm</T>
          </>
        ) : (
          <>
            <TextInput value={ft} onChangeText={(t) => setFt(digits(t).slice(0, 1))} placeholder="5" placeholderTextColor={C.faint} keyboardType="number-pad" maxLength={1} accessibilityLabel="Height, feet" style={[styles.heightBox, { width: 56 }]} />
            <T c={C.muted}>ft</T>
            <TextInput value={inch} onChangeText={(t) => setInch(digits(t).slice(0, 2))} placeholder="10" placeholderTextColor={C.faint} keyboardType="number-pad" maxLength={2} accessibilityLabel="Height, inches" style={[styles.heightBox, { width: 64 }]} />
            <T c={C.muted}>in</T>
          </>
        )}
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" disabled={!ok} onPress={save} style={[styles.heightSave, !ok && { opacity: 0.4 }]}>
          <T v="small" c="#FFFFFF" style={{ fontFamily: F.semi }}>
            Save
          </T>
        </Pressable>
      </View>
      {value ? (
        <Pressable accessibilityRole="button" onPress={() => (tap(), onChange(undefined))} hitSlop={6}>
          <T v="small" c={C.faint}>
            Remove height
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ---------- Details (icon rows with tap-to-pick chips) ---------- */

export function DetailsSection({ details, setDetails }) {
  const [open, setOpen] = useState(null);
  const filled = DETAILS.filter((d) => (d.multi ? details[d.key]?.length : details[d.key])).length;
  const pick = (d, o) => {
    tap();
    if (d.multi) {
      const cur = details[d.key] || [];
      // A "none" answer (Kinks: vanilla) stands alone: picking it clears the rest, picking anything else clears it.
      const next = cur.includes(o) ? cur.filter((x) => x !== o) : d.none && o === d.none ? [o] : [...cur.filter((x) => x !== d.none), o];
      setDetails({ ...details, [d.key]: next });
    } else {
      setDetails({ ...details, [d.key]: details[d.key] === o ? undefined : o });
      setOpen(null);
    }
  };
  return (
    <Section icon="spark" title="Details" caption={`All optional. ${filled} of ${DETAILS.length} added.`}>
      <View style={{ marginTop: 10 }}>
        {DETAILS.map((d, i) => {
          const v = details[d.key];
          const shown = d.multi ? (v || []).join(', ') : v;
          const isOpen = open === d.key;
          return (
            <View key={d.key} style={[styles.detailRow, i === DETAILS.length - 1 && !isOpen && { borderBottomWidth: 0 }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${d.label}${shown ? `: ${shown}` : ', not added'}`}
                onPress={() => {
                  tap();
                  setOpen(isOpen ? null : d.key);
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}
              >
                <View style={[styles.detailIcon, shown && { backgroundColor: C.pinkBg }]}>
                  <Icon name={d.icon} size={17} color={shown ? C.pinkL : C.muted} />
                </View>
                <T style={{ flex: 1, fontFamily: F.medium }}>{d.label}</T>
                <T v="small" c={shown ? C.ink : C.faint} numberOfLines={1} style={{ maxWidth: '45%', textAlign: 'right' }}>
                  {shown || 'Add'}
                </T>
                <Icon name={isOpen ? 'up' : 'down'} size={14} color={C.muted} stroke={2.2} />
              </Pressable>
              {isOpen && d.input === 'height' ? (
                <HeightInput
                  value={v}
                  onChange={(h) => {
                    setDetails({ ...details, height: h });
                    setOpen(null);
                  }}
                />
              ) : isOpen ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: 12, paddingLeft: 46 }}>
                  {d.options.map((o) => {
                    const on = d.multi ? (v || []).includes(o) : v === o;
                    return (
                      <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => pick(d, o)} style={[styles.optChip, on && { backgroundColor: C.pink, borderColor: C.pink }]}>
                        <T v="small" c={on ? '#FFFFFF' : C.ink2} style={{ fontFamily: on ? F.semi : F.medium }}>
                          {o}
                        </T>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </Section>
  );
}

/* ---------- Prompts (up to 3 questions with your answer) ---------- */

export function PromptsSection({ prompts, setPrompts }) {
  const [adding, setAdding] = useState(false);
  const used = prompts.map((p) => p.q);
  const free = PROMPTS.filter((q) => !used.includes(q));
  return (
    <Section icon="chat" title="Prompts" caption="Answer up to 3. Great openers for a match.">
      {prompts.map((p, i) => (
        <View key={p.q} style={styles.promptCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T c={C.pinkL} style={{ flex: 1, fontFamily: F.bold, fontSize: 12, letterSpacing: 0.5 }}>
              {p.q.toUpperCase()}
            </T>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove prompt ${p.q}`} onPress={() => setPrompts(prompts.filter((_, j) => j !== i))} hitSlop={8}>
              <Icon name="close" size={14} color={C.muted} stroke={2.4} />
            </Pressable>
          </View>
          <TextInput
            value={p.a}
            onChangeText={(t) => setPrompts(prompts.map((x, j) => (j === i ? { ...x, a: t.slice(0, 150) } : x)))}
            placeholder="Your answer"
            placeholderTextColor={C.faint}
            multiline
            selectionColor={C.pink}
            style={styles.promptInput}
            accessibilityLabel={`Answer to ${p.q}`}
          />
          <T v="small" c={C.faint} style={{ textAlign: 'right' }}>
            {(p.a || '').length}/150
          </T>
        </View>
      ))}
      {prompts.length < 3 ? (
        adding ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            {free.map((q) => (
              <Pressable
                key={q}
                accessibilityRole="button"
                onPress={() => {
                  tap();
                  setPrompts([...prompts, { q, a: '' }]);
                  setAdding(false);
                }}
                style={styles.optChip}
              >
                <T v="small" c={C.ink2} style={{ fontFamily: F.medium }}>
                  {q}
                </T>
              </Pressable>
            ))}
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tap();
              setAdding(true);
            }}
            style={styles.addPrompt}
          >
            <Icon name="plus" size={16} color={C.pinkL} stroke={2.4} />
            <T v="label" c={C.pinkL}>
              Add a prompt
            </T>
          </Pressable>
        )
      ) : null}
    </Section>
  );
}

/* ---------- Photos in Edit profile ---------- */

function PhotoGrid({ photos, setPhotos, masked, onMask }) {
  const [gridW, setGridW] = useState(0);
  const tileW = gridW ? Math.floor((gridW - 16) / 3) : 0;
  const tile = { width: tileW, height: Math.round(tileW * 1.25) };
  const add = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [3, 4], quality: 0.8 });
    if (!res.canceled && res.assets?.[0]) setPhotos([...photos, res.assets[0].uri].slice(0, 6));
  };
  const remove = (i) => {
    if (photos.length <= 1) {
      Alert.alert('Keep at least one photo', 'Add another photo first, then remove this one.');
      return;
    }
    setPhotos(photos.filter((_, j) => j !== i));
  };
  const makeMain = (i) => {
    tap();
    setPhotos([photos[i], ...photos.filter((_, j) => j !== i)]);
  };
  const slots = Array.from({ length: 6 }, (_, i) => photos[i]);
  return (
    <View style={styles.grid} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
      {!tileW
        ? null
        : slots.map((uri, i) =>
            uri ? (
              <Pressable
                key={`${uri}-${i}`}
                accessibilityRole="button"
                accessibilityLabel={i === 0 ? 'Main photo' : `Photo ${i + 1}, tap to make it your main photo`}
                onPress={() => i && makeMain(i)}
                style={[styles.slot, tile, i === 0 && styles.slotMain]}
              >
                <Image source={{ uri }} style={StyleSheet.absoluteFill} />
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove photo ${i + 1}`} onPress={() => remove(i)} hitSlop={8} style={styles.slotX}>
                  <Icon name="close" size={11} color={C.ink} stroke={3} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Mask photo ${i + 1}`}
                  onPress={() => onMask(i)}
                  hitSlop={6}
                  style={[styles.slotMask, masked[uri] && { backgroundColor: C.pink }]}
                >
                  <Icon name="mask" size={14} color="#FFFFFF" />
                </Pressable>
                {i === 0 ? (
                  <View style={styles.mainTag}>
                    <T c="#FFFFFF" style={{ fontFamily: F.bold, fontSize: 9 }}>
                      MAIN
                    </T>
                  </View>
                ) : null}
              </Pressable>
            ) : (
              <Pressable
                key={`empty-${i}`}
                accessibilityRole="button"
                accessibilityLabel="Add photo"
                onPress={add}
                style={[styles.slot, tile, styles.slotEmpty, i === photos.length && { borderColor: C.pink }]}
              >
                <Icon name="plus" size={20} color={i === photos.length ? C.pinkL : C.muted} />
              </Pressable>
            ),
          )}
    </View>
  );
}

/* ---------- Me › Edit profile ---------- */

function PreviewCard({ profile, name, age, bio, city, country }) {
  const photo = profile.photos?.[0];
  return (
    <View style={styles.preview}>
      <Photo uri={photo} blur={profile.blurFace} style={StyleSheet.absoluteFill} />
      {photo ? null : <LinearGradient colors={['#2A1A2A', '#141018']} style={StyleSheet.absoluteFill} />}
      <LinearGradient colors={['rgba(14,12,16,0)', 'rgba(14,12,16,0.92)']} style={styles.previewShade}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <T style={{ fontFamily: F.display, fontSize: 24 }} numberOfLines={1}>
            {name.trim() || 'You'}
            {age ? `, ${age}` : ''}
          </T>
          {profile.verified ? <Verified size={18} /> : null}
        </View>
        {city.trim() ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <Icon name="pin" size={13} color={C.ink2} />
            <T v="small" c={C.ink2}>
              {city.trim()}
              {country.trim() ? `, ${country.trim()}` : ''}
            </T>
          </View>
        ) : null}
        <T c={bio.trim() ? C.ink : C.faint} numberOfLines={2} style={{ fontSize: 14, lineHeight: 20, marginTop: 6 }}>
          {bio.trim() ? `“${bio.trim()}”` : 'Your description shows here.'}
        </T>
      </LinearGradient>
      <View style={styles.previewTag}>
        <Icon name="eye" size={12} color="#C9D6F2" />
        <T v="small" c="#C9D6F2" style={{ fontFamily: F.semi, fontSize: 11 }}>
          How others see you
        </T>
      </View>
    </View>
  );
}

export function EditProfile({ profile, setProfile, onBack }) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(profile.name || '');
  const [age, setAge] = useState(profile.age ? String(profile.age) : '');
  const [bio, setBio] = useState(profile.bio || '');
  const [prompt, setPrompt] = useState(profile.prompt || '');
  const [details, setDetails] = useState(profile.details || {});
  const [prompts, setPrompts] = useState(profile.prompts || []);
  const [country, setCountry] = useState(profile.country || '');
  const [city, setCity] = useState(profile.city || '');
  const [photos, setPhotos] = useState(profile.photos || []);
  const [masked, setMasked] = useState(profile.masked || {});
  const [blur, setBlur] = useState(!!profile.blurFace);
  const [masking, setMasking] = useState(null);
  const [intents, setIntents] = useState(profile.intents || []);
  const [answers, setAnswers] = useState(profile.boundaries || {});
  const [turnOns, setTurnOns] = useState(profile.turnOns || []);
  const [talk, setTalk] = useState(profile.talk || []);
  const ageNum = parseInt(age, 10);
  const valid = name.trim().length > 0 && ageNum >= 18 && ageNum < 100;
  const dirty =
    photos.join('|') !== (profile.photos || []).join('|') ||
    blur !== !!profile.blurFace ||
    name.trim() !== (profile.name || '') ||
    ageNum !== profile.age ||
    bio.trim() !== (profile.bio || '') ||
    prompt.trim() !== (profile.prompt || '') ||
    JSON.stringify(details) !== JSON.stringify(profile.details || {}) ||
    JSON.stringify(prompts) !== JSON.stringify(profile.prompts || []) ||
    country.trim() !== (profile.country || '') ||
    city.trim() !== (profile.city || '') ||
    intents.join('|') !== (profile.intents || []).join('|') ||
    JSON.stringify(answers) !== JSON.stringify(profile.boundaries || {}) ||
    turnOns.join('|') !== (profile.turnOns || []).join('|') ||
    talk.join('|') !== (profile.talk || []).join('|');
  const save = () => {
    if (!valid || !dirty) return;
    success();
    setProfile((p) => ({ ...p, name: name.trim(), age: ageNum, bio: bio.trim(), prompt: prompt.trim(), country: country.trim(), city: city.trim(), photos, masked, blurFace: blur, details, prompts: prompts.filter((x) => x.a?.trim()), intents, boundaries: answers, turnOns, talk }));
    onBack();
  };

  if (masking !== null && photos[masking]) {
    return (
      <MaskEditor
        photos={photos}
        start={masking}
        onCancel={() => setMasking(null)}
        onDone={(results) => {
          if (results.length) {
            const next = [...photos];
            const nextMasked = { ...masked };
            for (const r of results) {
              next[r.index] = r.uri;
              nextMasked[r.uri] = r.mask;
            }
            setPhotos(next);
            setMasked(nextMasked);
          }
          setMasking(null);
        }}
      />
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <LiquidBg />
      <View style={[styles.head, { paddingTop: insets.top + 4 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={styles.headBtn}>
          <Icon name="back" size={22} />
        </Pressable>
        <T style={{ flex: 1, fontFamily: F.semi, fontSize: 17, textAlign: 'center' }}>Edit profile</T>
        <View style={styles.headBtn} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 130 }} keyboardShouldPersistTaps="handled">
        <PreviewCard profile={{ ...profile, photos, blurFace: blur }} name={name} age={age} bio={bio} city={city} country={country} />
        <Section icon="image" title="Photos" caption="Tap a photo to make it your main one.">
          <PhotoGrid photos={photos} setPhotos={setPhotos} masked={masked} onMask={setMasking} />
          <View style={styles.photoOpt}>
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: F.medium }}>Blur my face until we match</T>
              <T v="small" c={C.muted}>
                Others see your photos blurred until you both like each other
              </T>
            </View>
            <Toggle value={blur} onChange={setBlur} label="Blur my face until we match" />
          </View>
        </Section>
        <Section icon="user" title="The basics" caption="Only your first name and age are shown.">
          <Field label="First name or nickname" icon="user" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" maxLength={30} />
          <Field
            label="Age"
            icon="cake"
            value={age}
            onChangeText={(t) => setAge(t.replace(/[^0-9]/g, ''))}
            placeholder="18+"
            keyboardType="number-pad"
            maxLength={2}
            hint={age.length === 2 && ageNum < 18 ? 'Tonight is 18+ only' : null}
          />
        </Section>
        <Section icon="flame" title="What you’re after" caption="Shown on your profile and used in Discover filters.">
          <IntentPicker intents={intents} setIntents={setIntents} first />
        </Section>
        <Section icon="lock" title="Your boundaries" caption="Yes, maybe or no for each.">
          <BoundaryPicker answers={answers} setAnswers={setAnswers} />
        </Section>
        <Section icon="heart" title="What turns you on" caption={`${turnOns.length} of ${MAX_TURN_ONS} · shared ones light up for matches.`}>
          <TurnOnPicker turnOns={turnOns} setTurnOns={setTurnOns} />
        </Section>
        <Section icon="chat" title="How you text" caption={`Pick up to ${MAX_TALK}, so matches know what to expect.`}>
          <TalkPicker talk={talk} setTalk={setTalk} first />
        </Section>
        <ProfileFields bio={bio} setBio={setBio} prompt={prompt} setPrompt={setPrompt} country={country} setCountry={setCountry} city={city} setCity={setCity} />
        <PromptsSection prompts={prompts} setPrompts={setPrompts} />
        <DetailsSection details={details} setDetails={setDetails} />
      </ScrollView>
      <LinearGradient colors={['rgba(14,12,16,0)', C.bg]} locations={[0, 0.35]} style={[styles.saveBar, { paddingBottom: insets.bottom + 12 }]}>
        <GradientButton title={dirty ? 'Save changes' : 'No changes yet'} disabled={!valid || !dirty} onPress={save} />
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  unitRow: { flexDirection: 'row', alignSelf: 'flex-start', borderRadius: 12, borderWidth: 1, borderColor: C.line2, padding: 3, gap: 3 },
  unitBtn: { paddingHorizontal: 14, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  unitBtnOn: { backgroundColor: C.pinkBg },
  heightBox: { width: 84, height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.bg, color: C.ink, fontFamily: F.semi, fontSize: 18, textAlign: 'center' },
  heightSave: { height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: C.pink, alignItems: 'center', justifyContent: 'center' },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  box: { flexDirection: 'row', alignItems: 'center', minHeight: 54, borderRadius: 16, borderWidth: 1.5, borderColor: '#2A242C', backgroundColor: C.surf3, paddingHorizontal: 14 },
  boxMulti: { alignItems: 'flex-start', paddingTop: 14, paddingBottom: 30 },
  boxFocus: { borderColor: C.pink, backgroundColor: '#1A1218' },
  boxIcon: { width: 22, marginRight: 10, alignItems: 'center' },
  input: { flex: 1, color: C.ink, fontFamily: F.body, fontSize: 16, paddingVertical: 12 },
  inputMulti: { minHeight: 84, paddingVertical: 0, lineHeight: 22, textAlignVertical: 'top' },
  clear: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#3A3439', alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  counter: { position: 'absolute', right: 14, bottom: 9 },
  section: { marginTop: 18, padding: 16, borderRadius: 22, backgroundColor: 'rgba(23,19,26,0.85)', borderWidth: 1, borderColor: C.line },
  sectionIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 32, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: '#3A3439', backgroundColor: 'rgba(255,255,255,0.02)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  slot: { borderRadius: 14, overflow: 'hidden', backgroundColor: C.surf2 },
  slotMain: { borderWidth: 2, borderColor: C.pink },
  slotEmpty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#4A4148', backgroundColor: C.surf3, alignItems: 'center', justifyContent: 'center' },
  slotX: { position: 'absolute', top: 5, right: 5, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(14,12,16,0.75)', alignItems: 'center', justifyContent: 'center' },
  slotMask: { position: 'absolute', right: 5, bottom: 5, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(14,12,16,0.75)', alignItems: 'center', justifyContent: 'center' },
  mainTag: { position: 'absolute', left: 5, bottom: 5, backgroundColor: C.pink, borderRadius: 7, paddingHorizontal: 5, paddingVertical: 2 },
  photoOpt: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: C.surf2 },
  detailRow: { borderBottomWidth: 1, borderBottomColor: C.line },
  detailIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: C.surf2, alignItems: 'center', justifyContent: 'center' },
  optChip: { height: 34, paddingHorizontal: 13, borderRadius: 17, borderWidth: 1.5, borderColor: '#3A3439', justifyContent: 'center' },
  promptCard: { marginTop: 12, padding: 14, borderRadius: 16, backgroundColor: '#1A1218', borderWidth: 1, borderColor: '#4A1A33' },
  promptInput: { color: C.ink, fontFamily: F.display, fontSize: 18, lineHeight: 24, minHeight: 50, marginTop: 6, padding: 0, textAlignVertical: 'top' },
  addPrompt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 48, marginTop: 12, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#4A1A33' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 14 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line },
  starter: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: C.pinkBg, borderWidth: 1, borderColor: '#4A1A33' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 4 },
  headBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  preview: { height: 230, borderRadius: 24, overflow: 'hidden', marginTop: 6, borderWidth: 1, borderColor: C.line },
  previewShade: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingTop: 60 },
  previewTag: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
    backgroundColor: 'rgba(14,12,16,0.7)',
  },
  saveBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 30 },
});
