import {
  AnimatedToggle,
  DimView,
  MotionPressable as Pressable,
  MotionRow,
  PulseDot,
  fadeIn,
  fadeOut,
  haptics,
} from '@/components/motion';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Avatar, AvatarStack, Button, Fab, Pill, T, Tag } from '@/components/ui';
import { Sheet, useLastValue } from '@/components/Sheet';
import { ChipSelect, DateField, Field } from '@/components/form';
import { useStore } from '@/store/StoreContext';
import { colors, radius, space } from '@/theme';
import { countdown, fmtShort } from '@/lib/date';
import { confirm } from '@/lib/confirm';
import { NO_TAG, TAG_OPTIONS, tagColor, tagLabel } from '@/lib/tags';
import { t } from '@/lib/i18n';
import { Member, Task } from '@/types';

type Filter = 'open' | 'mine' | 'all' | 'done';

export default function Tasks() {
  const { data, me, memberById, addTask, updateTask, claimTask, releaseTask, transferTask, completeTask, removeTask } = useStore();
  const [filter, setFilter] = useState<Filter>('open');
  const [form, setForm] = useState<Task | 'new' | null>(null);
  const [detail, setDetail] = useState<Task | null>(null);
  // The sheet keeps rendering the form it was opened with while it slides away.
  const shownForm = useLastValue(form);

  const list = useMemo(() => {
    let arr = [...data.tasks];
    if (filter === 'open') arr = arr.filter((x) => x.status === 'open');
    if (filter === 'done') arr = arr.filter((x) => x.status === 'done');
    if (filter === 'mine') arr = arr.filter((x) => x.assignees.includes(me.id));
    return arr.sort((a, b) => b.createdAt - a.createdAt);
  }, [data.tasks, filter, me.id]);

  return (
    <Screen fab={<Fab onPress={() => setForm('new')} />}>
      <View style={styles.filters}>
        <Pill label={t.tasks.open} active={filter === 'open'} onPress={() => setFilter('open')} />
        <Pill label={t.tasks.mine} active={filter === 'mine'} onPress={() => setFilter('mine')} />
        <Pill label={t.common.all} active={filter === 'all'} onPress={() => setFilter('all')} />
        <Pill label={t.common.done} active={filter === 'done'} onPress={() => setFilter('done')} />
      </View>

      {/* No wrapper keyed on `filter`: remounting the list would replace every
          row's exit with a cut. Per-row enter/exit/layout lets a filter change
          read as rows leaving and arriving. */}
      {list.length === 0 ? (
        <Animated.View style={{ paddingTop: 60, alignItems: 'center' }} entering={fadeIn} exiting={fadeOut}>
          <Ionicons name="checkbox-outline" size={34} color={colors.textFaint} />
          <T variant="small" style={{ marginTop: 10 }}>
            {t.tasks.empty}
          </T>
        </Animated.View>
      ) : (
        list.map((task, index) => {
          const crew = task.assignees.map((a) => memberById(a)).filter(Boolean) as Member[];
          const mine = task.assignees.includes(me.id);
          const done = task.status === 'done';
          return (
            <MotionRow key={task.id} index={index}>
              <Pressable onPress={() => setDetail(task)}>
                <DimView dim={done ? 0.55 : 1} style={styles.card}>
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <T variant="title" style={done ? { textDecorationLine: 'line-through' } : null}>
                        {task.title}
                      </T>
                      <T variant="small" numberOfLines={2} style={{ marginTop: 6 }}>
                        {task.description}
                      </T>
                    </View>
                    {task.tag ? <Tag label={tagLabel(task.tag)} color={tagColor(task.tag)} /> : null}
                    {task.date ? (
                      <View style={styles.datePill}>
                        <T variant="small" color={colors.red} style={{ fontWeight: '800' }}>
                          {countdown(task.date).text}
                        </T>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cardBottom}>
                    {/* Status text and action swap by key, so claiming a task
                        cross-fades in place instead of blinking to new copy. */}
                    <Animated.View key={`s-${task.status}`} entering={fadeIn}>
                      {done ? (
                        <Tag
                          label={t.tasks.doneBy(crew.map((c) => c.name).join(', ') || '—')}
                          color={colors.textFaint}
                        />
                      ) : crew.length ? (
                        <View style={styles.assigneeRow}>
                          <AvatarStack members={crew} size={22} max={3} />
                          <T variant="small" style={{ marginLeft: 8 }}>
                            {crew.length > 1 ? t.tasks.doingMany(crew.length) : t.tasks.doingOne(crew[0].name)}
                            {mine ? t.common.you : ''}
                          </T>
                        </View>
                      ) : (
                        <View style={styles.freeRow}>
                          {/* an unclaimed task is the one thing on this screen
                              asking to be picked up — so it breathes */}
                          <PulseDot size={8} />
                          <T variant="small" color={colors.red} style={{ fontWeight: '700' }}>
                            {t.tasks.free}
                          </T>
                        </View>
                      )}
                    </Animated.View>

                    <Animated.View key={`a-${task.status}-${mine}`} entering={fadeIn}>
                      {done ? null : mine ? (
                        <Pressable
                          style={[styles.claimBtn, { backgroundColor: colors.surfaceHi }]}
                          onPress={() => {
                            haptics.success();
                            completeTask(task.id);
                          }}
                        >
                          <T variant="small" color="#fff" style={{ fontWeight: '800' }}>
                            {t.tasks.doneBtn}
                          </T>
                        </Pressable>
                      ) : (
                        /* Same action either way — the label just says whether
                           you are starting it or joining someone. */
                        <Pressable style={styles.claimBtn} haptic="press" onPress={() => claimTask(task.id)}>
                          <T variant="small" color="#fff" style={{ fontWeight: '800' }}>
                            {crew.length ? t.common.join : t.common.claim}
                          </T>
                        </Pressable>
                      )}
                    </Animated.View>
                  </View>
                </DimView>
              </Pressable>
            </MotionRow>
          );
        })
      )}

      {/* Add sheet */}
      <TaskFormSheet
        key={shownForm === 'new' ? 'new' : shownForm?.id}
        visible={form !== null}
        target={shownForm}
        onClose={() => setForm(null)}
        onSubmit={(p, id) => {
          if (id) updateTask(id, p);
          else addTask(p);
          setForm(null);
        }}
      />

      {/* Detail sheet */}
      <TaskDetailSheet
        task={detail}
        meId={me.id}
        members={data.members}
        memberById={memberById}
        authorName={detail ? memberById(detail.createdBy)?.name : undefined}
        onClose={() => setDetail(null)}
        onEdit={() => { const current = detail; setDetail(null); setForm(current); }}
        onClaim={() => { if (detail) { claimTask(detail.id); setDetail(null); } }}
        onRelease={() => { if (detail) { releaseTask(detail.id); setDetail(null); } }}
        onTransfer={(to) => { if (detail) { transferTask(detail.id, to); setDetail(null); } }}
        onComplete={() => { if (detail) { completeTask(detail.id); setDetail(null); } }}
        onDelete={() => {
          if (!detail) return;
          const id = detail.id;
          confirm(t.tasks.deleteQ, '', () => { removeTask(id); setDetail(null); });
        }}
      />
    </Screen>
  );
}

function TaskFormSheet({
  target,
  visible,
  onClose,
  onSubmit,
}: {
  target: Task | 'new' | null;
  visible: boolean;
  onClose: () => void;
  onSubmit: (p: { title: string; description: string; date?: string; tag?: string }, id?: string) => void;
}) {
  const existing = target && target !== 'new' ? target : null;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [desc, setDesc] = useState(existing?.description ?? '');
  const [date, setDate] = useState<string | undefined>(existing?.date);
  const [withDate, setWithDate] = useState(Boolean(existing?.date));
  const [tag, setTag] = useState(existing?.tag ?? NO_TAG);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={existing ? t.tasks.sheet : t.tasks.sheetNew}
      footer={
        <Button
          title={existing ? t.common.save : t.tasks.add}
          tone="red"
          disabled={!title.trim()}
          onPress={() =>
            onSubmit(
              {
                title: title.trim(),
                description: desc.trim(),
                date: withDate ? date : undefined,
                tag: tag === NO_TAG ? undefined : tag,
              },
              existing?.id
            )
          }
        />
      }
    >
      <Field label={t.common.title} value={title} onChangeText={setTitle} placeholder={t.tasks.titlePh} autoFocus={!existing} />
      <Field label={t.common.description} value={desc} onChangeText={setDesc} placeholder={t.tasks.descPh} multiline />
      <ChipSelect label={t.common.tag} options={TAG_OPTIONS} value={tag} onChange={setTag} format={tagLabel} />
      <View style={[styles.toggleRow, { marginBottom: space.lg }]}>
        <T variant="body" style={{ fontWeight: '700' }}>{t.tasks.hasDeadline}</T>
        <AnimatedToggle value={withDate} onToggle={() => setWithDate((v) => !v)} />
      </View>
      {withDate ? (
        <Animated.View entering={fadeIn} exiting={fadeOut}>
          <DateField label={t.common.deadline} value={date} onChange={setDate} />
        </Animated.View>
      ) : null}
    </Sheet>
  );
}

function TaskDetailSheet({
  task,
  meId,
  members,
  memberById,
  authorName,
  onClose,
  onEdit,
  onClaim,
  onRelease,
  onTransfer,
  onComplete,
  onDelete,
}: {
  task: Task | null;
  meId: string;
  members: Member[];
  memberById: (id: string) => Member | undefined;
  authorName?: string;
  onClose: () => void;
  onEdit: () => void;
  onClaim: () => void;
  onRelease: () => void;
  onTransfer: (toMemberId: string) => void;
  onComplete: () => void;
  onDelete: () => void;
}) {
  // Keep the last task around through the closing animation — dropping it the
  // instant it's cleared would empty the sheet while it's still on screen.
  const shown = useLastValue(task);
  const [handing, setHanding] = useState(false);

  if (!shown) {
    return (
      <Sheet visible={false} onClose={onClose} title={t.tasks.sheet}>
        {null}
      </Sheet>
    );
  }

  const crew = shown.assignees.map((a) => memberById(a)).filter(Boolean) as Member[];
  const mine = shown.assignees.includes(meId);
  const done = shown.status === 'done';
  // Anyone not already on it — including whoever is, minus yourself.
  const candidates = members.filter((m) => m.id !== meId);

  return (
    <Sheet
      visible={!!task}
      onClose={onClose}
      title={t.tasks.sheet}
      footer={
        done ? null : mine ? (
          <Button title={t.tasks.markDone} tone="red" onPress={onComplete} />
        ) : (
          <Button
            title={crew.length ? t.common.join : t.common.claim}
            tone="red"
            onPress={onClaim}
          />
        )
      }
    >
      <T variant="h1">{shown.title}</T>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 12, flexWrap: 'wrap' }}>
        {shown.date ? <Tag label={t.tasks.due(fmtShort(shown.date))} color={colors.red} /> : null}
        {shown.tag ? <Tag label={tagLabel(shown.tag)} color={tagColor(shown.tag)} /> : null}
        <Tag label={t.tasks.author(authorName ?? '—')} color={colors.textDim} />
        {done ? <Tag label={t.tasks.completed} color={colors.textFaint} /> : null}
      </View>

      {shown.description ? (
        <>
          <T variant="label" style={{ marginBottom: 6 }}>{t.common.description}</T>
          <T variant="body" color={colors.textDim} style={{ marginBottom: space.xl }}>
            {shown.description}
          </T>
        </>
      ) : null}

      <T variant="label" style={{ marginBottom: 10 }}>
        {crew.length ? t.tasks.whoDoing : t.tasks.stillFree}
      </T>
      {crew.length ? (
        <View style={{ gap: space.sm, marginBottom: space.lg }}>
          {crew.map((m) => (
            <View key={m.id} style={styles.crewRow}>
              <Avatar member={m} size={26} />
              <T variant="body" style={{ flex: 1, marginLeft: space.md, fontWeight: '600' }}>
                {m.name}
                {m.id === meId ? t.common.you : ''}
              </T>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ marginBottom: space.lg }}>
          <T variant="small">{t.tasks.nobody}</T>
        </View>
      )}

      {/* Stepping off and handing over both only make sense once you are on it. */}
      {mine && !done ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title={t.tasks.release} tone="ghost" style={{ flex: 1 }} onPress={onRelease} />
            <Button
              title={t.tasks.transfer}
              tone="light"
              icon="swap-horizontal-outline"
              style={{ flex: 1 }}
              onPress={() => setHanding((v) => !v)}
            />
          </View>
          {handing ? (
            <Animated.View entering={fadeIn} exiting={fadeOut} style={{ marginTop: space.md }}>
              <T variant="label" style={{ marginBottom: 8 }}>
                {t.tasks.transferTo}
              </T>
              <View style={{ gap: space.sm }}>
                {candidates.map((m) => (
                  <Pressable
                    key={m.id}
                    style={styles.crewRow}
                    haptic="tap"
                    onPress={() => {
                      setHanding(false);
                      onTransfer(m.id);
                    }}
                  >
                    <Avatar member={m} size={26} />
                    <T variant="body" style={{ flex: 1, marginLeft: space.md, fontWeight: '600' }}>
                      {m.name}
                    </T>
                    <Ionicons name="arrow-forward" size={16} color={colors.textFaint} />
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          ) : null}
        </>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10, marginTop: space.md }}>
        <Button title={t.tasks.edit} tone="light" icon="create-outline" style={{ flex: 1 }} onPress={onEdit} />
        <Button title={t.common.delete} tone="ghost" icon="trash-outline" style={{ flex: 1 }} onPress={onDelete} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 8, marginBottom: space.md, flexWrap: 'wrap' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, marginBottom: space.sm },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  datePill: { backgroundColor: colors.redSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6 },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  assigneeRow: { flexDirection: 'row', alignItems: 'center' },
  freeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  crewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: space.md,
  },
  claimBtn: { backgroundColor: colors.red, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
