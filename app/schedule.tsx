import {
  MotionPressable as Pressable,
  MotionRow,
  MotionView,
  duration,
  fadeIn,
  haptics,
  useSelectProgress,
} from '@/components/motion';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AvatarStack, Button, IconButton, T } from '@/components/ui';
import { Sheet, useLastValue } from '@/components/Sheet';
import { ChipSelect, Field } from '@/components/form';
import { useStore } from '@/store/StoreContext';
import { colors, radius, space } from '@/theme';
import { WEEKDAYS, WEEKDAYS_FULL } from '@/lib/date';
import { t } from '@/lib/i18n';
import { confirm } from '@/lib/confirm';
import { WorkHour } from '@/types';

const WD_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Mon..Sun

export default function Schedule() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, me, memberById, addWorkHour, updateWorkHour, toggleAttend, removeWorkHour } = useStore();
  const [form, setForm] = useState<WorkHour | 'new' | null>(null);
  const shownForm = useLastValue(form);

  const byDay = useMemo(() => {
    const map: Record<number, typeof data.workHours> = {};
    for (const w of data.workHours) (map[w.weekday] ??= []).push(w);
    for (const k of Object.keys(map)) map[+k].sort((a, b) => a.start.localeCompare(b.start));
    return map;
  }, [data.workHours]);

  const todayWeekday = new Date().getDay();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.topbar, { paddingTop: insets.top + 8 }]}>
        <IconButton icon="chevron-back" tone="surface" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <T variant="h2">{t.schedule.title}</T>
        <IconButton icon="add" tone="red" onPress={() => setForm('new')} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: space.xl, paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        <T variant="body" color={colors.textDim} style={{ marginBottom: space.xl }}>
          {t.schedule.intro}
        </T>

        {WD_ORDER.map((wd) => {
          const slots = byDay[wd] || [];
          if (!slots.length) return null;
          const isToday = wd === todayWeekday;
          return (
            <MotionView key={wd} style={{ marginBottom: space.xl }}>
              <View style={styles.dayHeader}>
                <T variant="h2" color={isToday ? colors.red : colors.text}>
                  {WEEKDAYS_FULL[wd]}
                </T>
                {isToday ? (
                  <View style={styles.todayBadge}>
                    <T variant="small" color="#fff" style={{ fontWeight: '800' }}>
                      {t.schedule.today}
                    </T>
                  </View>
                ) : null}
              </View>

              {slots.map((w) => {
                const attendees = w.attendees.map((id) => memberById(id)!).filter(Boolean);
                const iAttend = w.attendees.includes(me.id);
                return (
                  <MotionRow key={w.id} style={styles.slot}>
                    <View style={styles.timeCol}>
                      <T variant="title" color={colors.red}>{w.start}</T>
                      <View style={styles.timeLine} />
                      <T variant="small">{w.end}</T>
                    </View>
                    <View style={{ flex: 1, marginLeft: space.lg }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <T variant="title" style={{ flex: 1 }}>{w.title}</T>
                        <Pressable hitSlop={8} scaleTo={0.86} haptic="select" onPress={() => setForm(w)}>
                          <Ionicons name="create-outline" size={18} color={colors.textFaint} />
                        </Pressable>
                      </View>
                      <View style={styles.slotBottom}>
                        <AvatarStack members={attendees} size={26} />
                        <AttendButton attending={iAttend} onPress={() => toggleAttend(w.id)} />
                      </View>
                    </View>
                  </MotionRow>
                );
              })}
            </MotionView>
          );
        })}

        {data.workHours.length === 0 ? (
          <View style={{ alignItems: 'center', paddingTop: 40 }}>
            <Ionicons name="calendar-outline" size={34} color={colors.textFaint} />
            <T variant="small" style={{ marginTop: 10 }}>{t.schedule.empty}</T>
          </View>
        ) : null}
      </ScrollView>

      <WorkHourFormSheet
        key={shownForm === 'new' ? 'new' : shownForm?.id}
        visible={form !== null}
        target={shownForm}
        onClose={() => setForm(null)}
        onSubmit={(p, id) => {
          if (id) updateWorkHour(id, p);
          else addWorkHour(p);
          setForm(null);
        }}
        onDelete={(id) => confirm(t.schedule.deleteQ, '', () => { removeWorkHour(id); setForm(null); })}
      />
    </View>
  );
}

/** Signing up for a slot: fill cross-fades, label swaps behind a fade. */
function AttendButton({ attending, onPress }: { attending: boolean; onPress: () => void }) {
  const p = useSelectProgress(attending, duration.chip);
  const bg = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], [colors.surfaceHi, colors.red]),
  }));
  return (
    <Pressable
      style={[styles.attendBtn, bg] as any}
      onPress={() => {
        if (attending) haptics.select();
        else haptics.success();
        onPress();
      }}
    >
      <Animated.View key={attending ? 'in' : 'out'} entering={fadeIn}>
        <T variant="small" color="#fff" style={{ fontWeight: '800' }}>
          {attending ? t.common.imIn : t.schedule.signUp}
        </T>
      </Animated.View>
    </Pressable>
  );
}

function WorkHourFormSheet({
  target,
  visible,
  onClose,
  onSubmit,
  onDelete,
}: {
  target: WorkHour | 'new' | null;
  visible: boolean;
  onClose: () => void;
  onSubmit: (p: { title: string; weekday: number; start: string; end: string }, id?: string) => void;
  onDelete: (id: string) => void;
}) {
  const existing = target && target !== 'new' ? target : null;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [weekday, setWeekday] = useState<string>(WEEKDAYS[existing ? existing.weekday : 1]);
  const [start, setStart] = useState(existing?.start ?? '18:00');
  const [end, setEnd] = useState(existing?.end ?? '21:00');

  const timeOk = (t: string) => /^\d{1,2}:\d{2}$/.test(t.trim());
  const valid = title.trim() && timeOk(start) && timeOk(end);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={existing ? t.schedule.sheet : t.schedule.sheetNew}
      footer={
        <Button
          title={existing ? t.common.save : t.schedule.add}
          tone="red"
          disabled={!valid}
          onPress={() =>
            onSubmit(
              { title: title.trim(), weekday: WEEKDAYS.indexOf(weekday), start: start.trim(), end: end.trim() },
              existing?.id
            )
          }
        />
      }
    >
      <Field label={t.common.title} value={title} onChangeText={setTitle} placeholder={t.schedule.titlePh} autoFocus={!existing} />
      <ChipSelect label={t.schedule.weekday} options={WEEKDAYS} value={weekday as any} onChange={(v) => setWeekday(v)} />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Field label={t.schedule.start} value={start} onChangeText={setStart} placeholder="18:00" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label={t.schedule.end} value={end} onChangeText={setEnd} placeholder="21:00" />
        </View>
      </View>
      {existing ? (
        <Button title={t.common.delete} tone="ghost" icon="trash-outline" style={{ marginTop: 10 }} onPress={() => onDelete(existing.id)} />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingBottom: space.md,
  },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: space.md },
  todayBadge: { backgroundColor: colors.red, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  slot: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    marginBottom: space.md,
  },
  timeCol: { alignItems: 'center', width: 52 },
  timeLine: { width: 2, height: 18, backgroundColor: colors.stroke, marginVertical: 4 },
  slotBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  attendBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: radius.pill },
});
