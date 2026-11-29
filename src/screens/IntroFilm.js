// The brand film "The Art of It", played once, the first time someone opens the app (after the opening
// animation). Full film with voice and music; Skip is always visible. Made in ad/ (APP_CUT=1 python
// ad/scripts/build-v11-lessons.py -> assets/intro-film.mp4). On web, browsers block autoplay with sound, so it
// starts muted there with a "Tap for sound" button.
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../theme';

const FILM = require('../../assets/intro-film.mp4');
export const INTRO_FILM_SEEN = 'tonight.introFilmSeen';

export function IntroFilm({ onDone }) {
  const insets = useSafeAreaInsets();
  const [muted, setMuted] = useState(Platform.OS === 'web');
  const player = useVideoPlayer(FILM, (p) => {
    p.loop = false;
    p.muted = Platform.OS === 'web';
    p.play();
  });

  useEffect(() => {
    const end = player.addListener('playToEnd', onDone);
    // play() in the setup can come before the file is loaded (seen on web): start again once it's ready
    const ready = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay' && !player.playing) player.play();
    });
    return () => { end.remove(); ready.remove(); };
  }, [player, onDone]);

  const unmute = () => {
    player.muted = false;
    setMuted(false);
  };

  return (
    <View style={s.wrap}>
      <VideoView style={s.video} player={player} contentFit="contain" nativeControls={false} allowsFullscreen={false} />
      <Pressable
        onPress={onDone}
        accessibilityRole="button"
        accessibilityLabel="Skip the intro film"
        hitSlop={12}
        style={[s.pill, { top: insets.top + 12, right: 16 }]}
      >
        <Text style={s.pillText}>Skip</Text>
      </Pressable>
      {muted ? (
        <Pressable onPress={unmute} accessibilityRole="button" style={[s.pill, { top: insets.top + 12, left: 16 }]}>
          <Text style={s.pillText}>Tap for sound</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, backgroundColor: C.bg, zIndex: 50, overflow: 'hidden' },
  video: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  pill: {
    position: 'absolute',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: 'rgba(14,12,16,0.62)',
    borderWidth: 1,
    borderColor: 'rgba(244,239,234,0.25)',
  },
  pillText: { color: C.ink, fontFamily: F.bold, fontSize: 14 },
});
