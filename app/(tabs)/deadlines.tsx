import {
  AnimatedCheck,
  DimView,
  MotionPressable as Pressable,
  MotionRow,
  fadeIn,
  fadeOut,
} from '@/components/motion';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Button, Fab, Pill, T, Tag } from '@/components/ui';
import { Sheet, useLastValue } from '@/components/Sheet';
import { ChipSelect, DateField, Field } from '@/components/form';
import { useStore } from '@/store/StoreContext';
import { colors, radius, space } from '@/theme';
import { countdown, daysLeft, fmtShort, todayISO } from '@/lib/date';
import { confirm } from '@/lib/confirm';
import { NO_TAG, TAG_OPTIONS, tagColor, tagLabel } from '@/lib/tags';
import { t } from '@/lib/i18n';
import { Deadline } from '@/types';

type Filter = 'all' | 'active' | 'done';

export default function Deadlines() {
  const { data, addDeadline, updateDeadline, toggleDeadlineDone, removeDeadline } = useStore();
  const [filter, setFilter] = useState<Filter>('active');
  const [editing, setEditing] = useState<Deadline | 'new' | null>(null);
  const shownEditing = useLastValue(editing);

  const list = useMemo(() => {
    let arr = [...data.deadlines];
    if (filter === 'active') arr = arr.filter((d) => d.status === 'active');
    if (filter === 'done') arr = arr.filter((d) => d.status === 'done');
    return arr.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'done' ? 1 : -1;
      return daysLeft(a.date) - daysLeft(b.date);
    });
  }, [data.deadlines, filter]);

  return (
    <Screen fab={<Fab onPress={() => setEditing('new')} />}>
      <View style={styles.filters}>
        <Pill label={t.deadlines.active} active={filter === 'active'} onPress={() => setFilter('active')} />
        <Pill label={t.common.all} active={filter === 'all'} onPress={() => setFilter('all')} />
        <Pill label={t.common.done} active={filter === 'done'} onPress={() => setFilter('done')} />
      </View>

      {/* Rows own their enter/exit/layout, so ticking one done or switching
          filters re-sorts the list in front of you instead of cutting to it. */}
      {list.length === 0 ? (
        <Animated.View style={{ paddingTop: 60, alignItems: 'center' }} entering={fadeIn} exiting={fadeOut}>
          <Ionicons name="flame-outline" size={34} color={colors.textFaint} />
          <T variant="small" style={{ marginTop: 10 }}>
            {t.deadlines.empty}
          </T>
        </Animated.View>
      ) : (
        list.map((d, index) => {
          const cd = countdown(d.date);
          const done = d.status === 'done';
          return (
            <MotionRow key={d.id} index={index}>
              <Pressable onPress={() => setEditing(d)}>
                <DimView dim={done ? 0.5 : 1} style={styles.card}>
                  <AnimatedCheck checked={done} onPress={() => toggleDeadlineDone(d.id)} />
                  <View style={{ flex: 1, marginLeft: space.md }}>
                    <T variant="title" style={done ? { textDecorationLine: 'line-through' } : null}>
                      {d.title}
                    </T>
                    <View style={styles.metaRow}>
                      <Tag label={d.project} color={colors.textDim} />
                      {d.tag ? <Tag label={tagLabel(d.tag)} color={tagColor(d.tag)} /> : null}
                    </View>
                  </View>
                  {!done ? (
                    <Animated.View
                      key="cd"
                      entering={fadeIn}
                      style={[
                        styles.cd,
                        cd.overdue
                          ? { backgroundColor: colors.red }
                          : cd.urgent
                          ? { backgroundColor: colors.redSoft }
                          : { backgroundColor: colors.surfaceHi },
                      ]}
                    >
                      <T
                        variant="small"
                        color={cd.overdue ? '#fff' : cd.urgent ? colors.red : colors.text}
                        style={{ fontWeight: '800' }}
                      >
                        {cd.text}
                      </T>
                      <T variant="small" color={cd.overdue ? 'rgba(255,255,255,0.8)' : colors.textDim} style={{ fontSize: 11 }}>
                        {fmtShort(d.date)}
                      </T>
                    </Animated.View>
                  ) : (
                    <Animated.View key="done" entering={fadeIn}>
                      <Tag label={t.common.done} color={colors.textFaint} />
                    </Animated.View>
                  )}
                </DimView>
              </Pressable>
            </MotionRow>
          );
        })
      )}

      <DeadlineSheet
        key={shownEditing === 'new' ? 'new' : shownEditing?.id}
        visible={editing !== null}
        editing={shownEditing}
        onClose={() => setEditing(null)}
        onSave={(payload, id) => {
          if (id) updateDeadline(id, payload);
          else addDeadline(payload);
          setEditing(null);
        }}
        onDelete={(id) => confirm(t.deadlines.deleteQ, '', () => { removeDeadline(id); setEditing(null); })}
      />
    </Screen>
  );
}

function DeadlineSheet({
  editing,
  visible,
  onClose,
  onSave,
  onDelete,
}: {
  editing: Deadline | 'new' | null;
  visible: boolean;
  onClose: () => void;
  onSave: (payload: Omit<Deadline, 'id' | 'createdAt' | 'status'>, id?: string) => void;
  onDelete: (id: string) => void;
}) {
  const existing = editing && editing !== 'new' ? editing : null;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [project, setProject] = useState(existing?.project ?? '');
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [tag, setTag] = useState(existing?.tag ?? NO_TAG);

  const valid = title.trim().length > 0 && project.trim().length > 0;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={existing ? t.deadlines.sheet : t.deadlines.sheetNew}
      footer={
        <Button
          title={existing ? t.common.save : t.deadlines.add}
          tone="red"
          disabled={!valid}
          onPress={() =>
            onSave(
              { title: title.trim(), project: project.trim(), date, tag: tag === NO_TAG ? undefined : tag },
              existing?.id
            )
          }
        />
      }
    >
      <Field label={t.deadlines.what} value={title} onChangeText={setTitle} placeholder={t.deadlines.whatPh} autoFocus />
      <Field label={t.common.project} value={project} onChangeText={setProject} placeholder={t.deadlines.projectPh} />
      <ChipSelect label={t.common.tag} options={TAG_OPTIONS} value={tag} onChange={setTag} format={tagLabel} />
      <DateField label={t.common.deadline} value={date} onChange={setDate} />
      {existing ? (
        <Button title={t.common.delete} tone="ghost" style={{ marginTop: 10 }} onPress={() => onDelete(existing.id)} />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 8, marginBottom: space.md, flexWrap: 'wrap' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.md,
    marginBottom: space.sm,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  cd: {
    alignItems: 'center',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 66,
    gap: 2,
  },
});
