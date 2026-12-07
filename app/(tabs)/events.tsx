import {
  MotionPressable as Pressable,
  MotionRow,
  duration,
  fadeIn,
  haptics,
  spring,
  springTo,
  timing,
  useSelectProgress,
} from '@/components/motion';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AvatarStack, Button, Fab, T, Tag } from '@/components/ui';
import { Sheet, useLastValue } from '@/components/Sheet';
import { ChipSelect, DateField, Field } from '@/components/form';
import { useStore } from '@/store/StoreContext';
import { colors, radius, space } from '@/theme';
import { daysLeft, fmtLong, todayISO } from '@/lib/date';
import { confirm } from '@/lib/confirm';
import { EventItem } from '@/types';
import { t, valueLabel } from '@/lib/i18n';

/** Stored as the Russian label (shared with the database); shown through valueLabel. */
const KINDS = ['Митап', 'Хакатон', 'Конференция', 'Воркшоп', 'Выставка'] as const;

export default function Events() {
  const { data, me, memberById, addEvent, updateEvent, toggleGoing, removeEvent } = useStore();
  const [form, setForm] = useState<EventItem | 'new' | null>(null);
  const shownForm = useLastValue(form);

  const list = useMemo(
    () => [...data.events].sort((a, b) => daysLeft(a.date) - daysLeft(b.date)),
    [data.events]
  );

  return (
    <Screen fab={<Fab onPress={() => setForm('new')} />}>
      {list.map((e, idx) => {
        const going = e.going.map((id) => memberById(id)!).filter(Boolean);
        const iGo = e.going.includes(me.id);
        const dl = daysLeft(e.date);
        const featured = idx === 0;
        return (
          <MotionRow key={e.id} index={idx}>
            <Pressable onPress={() => setForm(e)} style={[styles.card, featured ? { backgroundColor: colors.red } : null]}>
              <View style={styles.cardHead}>
                <Tag label={valueLabel(e.kind)} color={featured ? 'rgba(255,255,255,0.9)' : colors.red} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <T variant="small" color={featured ? 'rgba(255,255,255,0.8)' : colors.textDim} style={{ fontWeight: '700' }}>
                    {dl < 0 ? t.events.past : dl === 0 ? t.events.today : t.events.inDays(dl)}
                  </T>
                  <Ionicons name="create-outline" size={16} color={featured ? 'rgba(255,255,255,0.7)' : colors.textFaint} />
                </View>
              </View>

              <T variant="h1" color={featured ? '#fff' : colors.text} style={{ marginTop: 12 }}>
                {e.title}
              </T>

              <View style={styles.metaRow}>
                <Ionicons name="calendar-outline" size={15} color={featured ? 'rgba(255,255,255,0.8)' : colors.textDim} />
                <T variant="small" color={featured ? 'rgba(255,255,255,0.85)' : colors.textDim} style={{ marginLeft: 6 }}>
                  {fmtLong(e.date)}
                </T>
                <Ionicons name="location-outline" size={15} color={featured ? 'rgba(255,255,255,0.8)' : colors.textDim} style={{ marginLeft: 14 }} />
                <T variant="small" color={featured ? 'rgba(255,255,255,0.85)' : colors.textDim} style={{ marginLeft: 6 }}>
                  {e.location}
                </T>
              </View>

              <View style={styles.cardBottom}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {going.length ? <AvatarStack members={going} size={28} /> : null}
                  <T variant="small" color={featured ? 'rgba(255,255,255,0.85)' : colors.textDim} style={{ marginLeft: going.length ? 10 : 0 }}>
                    {going.length ? t.events.going(going.length) : t.events.nobody}
                  </T>
                </View>
                <GoButton going={iGo} featured={featured} onPress={() => toggleGoing(e.id)} />
              </View>
            </Pressable>
          </MotionRow>
        );
      })}

      <EventFormSheet
        key={shownForm === 'new' ? 'new' : shownForm?.id}
        visible={form !== null}
        target={shownForm}
        onClose={() => setForm(null)}
        onSubmit={(p, id) => {
          if (id) updateEvent(id, p);
          else addEvent(p);
          setForm(null);
        }}
        onDelete={(id) => confirm(t.events.deleteQ, '', () => { removeEvent(id); setForm(null); })}
      />
    </Screen>
  );
}

/**
 * "Я иду" is the one commitment on this screen, so the press has to land:
 * the pill's fill cross-fades rather than snapping, the label swaps behind a
 * fade, and the whole thing takes a small bow when you opt in.
 */
function GoButton({
  going,
  featured,
  onPress,
}: {
  going: boolean;
  featured: boolean;
  onPress: () => void;
}) {
  const p = useSelectProgress(going, duration.chip);
  const pop = useSharedValue(1);
  const off = featured ? 'rgba(0,0,0,0.25)' : colors.surfaceHi;
  const on = featured ? '#fff' : colors.red;
  const bg = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], [off, on]),
    transform: [{ scale: pop.value }],
  }));
  const fg = useAnimatedStyle(() => ({
    color: interpolateColor(p.value, [0, 1], ['#fff', featured ? colors.red : '#fff']),
  }));
  return (
    <Pressable
      style={[styles.goBtn, bg] as any}
      onPress={() => {
        if (!going) {
          haptics.success();
          // a little bow, only when joining — leaving doesn't need a flourish
          pop.value = withSequence(timing(1.06, 110), springTo(1, spring.pop));
        } else {
          haptics.select();
        }
        onPress();
      }}
    >
      <Animated.View key={going ? 'in' : 'out'} entering={fadeIn}>
        <Animated.Text style={[{ fontSize: 13, lineHeight: 17, fontWeight: '800' }, fg]}>
          {going ? t.events.goOn : t.events.go}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

function EventFormSheet({
  target,
  visible,
  onClose,
  onSubmit,
  onDelete,
}: {
  target: EventItem | 'new' | null;
  visible: boolean;
  onClose: () => void;
  onSubmit: (p: { title: string; kind: string; date: string; location: string }, id?: string) => void;
  onDelete: (id: string) => void;
}) {
  const existing = target && target !== 'new' ? target : null;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [kind, setKind] = useState<string>(existing?.kind ?? 'Митап');
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [location, setLocation] = useState(existing?.location ?? '');

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={existing ? t.events.sheet : t.events.sheetNew}
      footer={
        <Button
          title={existing ? t.common.save : t.events.add}
          tone="red"
          disabled={!title.trim() || !location.trim()}
          onPress={() => onSubmit({ title: title.trim(), kind, date, location: location.trim() }, existing?.id)}
        />
      }
    >
      <Field label={t.common.title} value={title} onChangeText={setTitle} placeholder={t.events.titlePh} autoFocus={!existing} />
      <ChipSelect label={t.events.kind} options={KINDS} value={kind as any} onChange={(v) => setKind(v)} format={valueLabel} />
      <Field label={t.events.place} value={location} onChangeText={setLocation} placeholder={t.events.placePh} />
      <DateField label={t.common.date} value={date} onChange={setDate} />
      {existing ? (
        <Button title={t.common.delete} tone="ghost" icon="trash-outline" style={{ marginTop: 10 }} onPress={() => onDelete(existing.id)} />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.lg, marginBottom: space.sm },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, flexWrap: 'wrap' },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  goBtn: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: radius.pill },
});
