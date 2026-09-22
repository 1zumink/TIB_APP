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
import { NO_TAG, TAG_OPTIONS, tagColor } from '@/lib/tags';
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
    if (filter === 'open') arr = arr.filter((t) => t.status === 'open');
    if (filter === 'done') arr = arr.filter((t) => t.status === 'done');
    if (filter === 'mine') arr = arr.filter((t) => t.assignees.includes(me.id));
    return arr.sort((a, b) => b.createdAt - a.createdAt);
  }, [data.tasks, filter, me.id]);

  return (
    <Screen fab={<Fab onPress={() => setForm('new')} />}>
      <View style={styles.filters}>
        <Pill label="Открытые" active={filter === 'open'} onPress={() => setFilter('open')} />
        <Pill label="Мои" active={filter === 'mine'} onPress={() => setFilter('mine')} />
        <Pill label="Все" active={filter === 'all'} onPress={() => setFilter('all')} />
        <Pill label="Готово" active={filter === 'done'} onPress={() => setFilter('done')} />
      </View>

      {/* No wrapper keyed on `filter`: remounting the list would replace every
          row's exit with a cut. Per-row enter/exit/layout lets a filter change
          read as rows leaving and arriving. */}
      {list.length === 0 ? (
        <Animated.View style={{ paddingTop: 60, alignItems: 'center' }} entering={fadeIn} exiting={fadeOut}>
          <Ionicons name="checkbox-outline" size={34} color={colors.textFaint} />
          <T variant="small" style={{ marginTop: 10 }}>
            Нет тасок в этом фильтре
          </T>
        </Animated.View>
      ) : (
        list.map((t, index) => {
          const crew = t.assignees.map((a) => memberById(a)).filter(Boolean) as Member[];
          const mine = t.assignees.includes(me.id);
          const done = t.status === 'done';
          return (
            <MotionRow key={t.id} index={index}>
              <Pressable onPress={() => setDetail(t)}>
                <DimView dim={done ? 0.55 : 1} style={styles.card}>
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <T variant="title" style={done ? { textDecorationLine: 'line-through' } : null}>
                        {t.title}
                      </T>
                      <T variant="small" numberOfLines={2} style={{ marginTop: 6 }}>
                        {t.description}
                      </T>
                    </View>
                    {t.tag ? <Tag label={t.tag} color={tagColor(t.tag)} /> : null}
                    {t.date ? (
                      <View style={styles.datePill}>
                        <T variant="small" color={colors.red} style={{ fontWeight: '800' }}>
                          {countdown(t.date).text}
                        </T>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cardBottom}>
                    {/* Status text and action swap by key, so claiming a task
                        cross-fades in place instead of blinking to new copy. */}
                    <Animated.View key={`s-${t.status}`} entering={fadeIn}>
                      {done ? (
                        <Tag
                          label={`Сделали: ${crew.map((c) => c.name).join(', ') || '—'}`}
                          color={colors.textFaint}
                        />
                      ) : crew.length ? (
                        <View style={styles.assigneeRow}>
                          <AvatarStack members={crew} size={22} max={3} />
                          <T variant="small" style={{ marginLeft: 8 }}>
                            {crew.length > 1 ? `Делают ${crew.length}` : `Делает ${crew[0].name}`}
                            {mine ? ' · ты' : ''}
                          </T>
                        </View>
                      ) : (
                        <View style={styles.freeRow}>
                          {/* an unclaimed task is the one thing on this screen
                              asking to be picked up — so it breathes */}
                          <PulseDot size={8} />
                          <T variant="small" color={colors.red} style={{ fontWeight: '700' }}>
                            Свободна
                          </T>
                        </View>
                      )}
                    </Animated.View>

                    <Animated.View key={`a-${t.status}-${mine}`} entering={fadeIn}>
                      {done ? null : mine ? (
                        <Pressable
                          style={[styles.claimBtn, { backgroundColor: colors.surfaceHi }]}
                          onPress={() => {
                            haptics.success();
                            completeTask(t.id);
                          }}
                        >
                          <T variant="small" color="#fff" style={{ fontWeight: '800' }}>
                            Готово ✓
                          </T>
                        </Pressable>
                      ) : (
                        /* Same action either way — the label just says whether
                           you are starting it or joining someone. */
                        <Pressable style={styles.claimBtn} haptic="press" onPress={() => claimTask(t.id)}>
                          <T variant="small" color="#fff" style={{ fontWeight: '800' }}>
                            {crew.length ? 'Присоединиться' : 'Беру на себя'}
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
        onEdit={() => { const t = detail; setDetail(null); setForm(t); }}
        onClaim={() => { if (detail) { claimTask(detail.id); setDetail(null); } }}
        onRelease={() => { if (detail) { releaseTask(detail.id); setDetail(null); } }}
        onTransfer={(to) => { if (detail) { transferTask(detail.id, to); setDetail(null); } }}
        onComplete={() => { if (detail) { completeTask(detail.id); setDetail(null); } }}
        onDelete={() => {
          if (!detail) return;
          const id = detail.id;
          confirm('Удалить таску?', '', () => { removeTask(id); setDetail(null); });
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
      title={existing ? 'Таска' : 'Новая таска'}
      footer={
        <Button
          title={existing ? 'Сохранить' : 'Добавить таску'}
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
      <Field label="Название" value={title} onChangeText={setTitle} placeholder="Что нужно сделать" autoFocus={!existing} />
      <Field label="Описание" value={desc} onChangeText={setDesc} placeholder="Детали, ссылки, контекст" multiline />
      <ChipSelect label="Тег" options={TAG_OPTIONS} value={tag} onChange={setTag} />
      <View style={[styles.toggleRow, { marginBottom: space.lg }]}>
        <T variant="body" style={{ fontWeight: '700' }}>Есть дедлайн</T>
        <AnimatedToggle value={withDate} onToggle={() => setWithDate((v) => !v)} />
      </View>
      {withDate ? (
        <Animated.View entering={fadeIn} exiting={fadeOut}>
          <DateField label="Дедлайн" value={date} onChange={setDate} />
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
      <Sheet visible={false} onClose={onClose} title="Таска">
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
      title="Таска"
      footer={
        done ? null : mine ? (
          <Button title="Отметить готовой" tone="red" onPress={onComplete} />
        ) : (
          <Button
            title={crew.length ? 'Присоединиться' : 'Беру на себя'}
            tone="red"
            onPress={onClaim}
          />
        )
      }
    >
      <T variant="h1">{shown.title}</T>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 12, flexWrap: 'wrap' }}>
        {shown.date ? <Tag label={`Дедлайн ${fmtShort(shown.date)}`} color={colors.red} /> : null}
        {shown.tag ? <Tag label={shown.tag} color={tagColor(shown.tag)} /> : null}
        <Tag label={`Автор: ${authorName ?? '—'}`} color={colors.textDim} />
        {done ? <Tag label="Выполнена" color={colors.textFaint} /> : null}
      </View>

      {shown.description ? (
        <>
          <T variant="label" style={{ marginBottom: 6 }}>Описание</T>
          <T variant="body" color={colors.textDim} style={{ marginBottom: space.xl }}>
            {shown.description}
          </T>
        </>
      ) : null}

      <T variant="label" style={{ marginBottom: 10 }}>
        {crew.length ? 'Кто делает' : 'Пока свободна'}
      </T>
      {crew.length ? (
        <View style={{ gap: space.sm, marginBottom: space.lg }}>
          {crew.map((m) => (
            <View key={m.id} style={styles.crewRow}>
              <Avatar member={m} size={26} />
              <T variant="body" style={{ flex: 1, marginLeft: space.md, fontWeight: '600' }}>
                {m.name}
                {m.id === meId ? ' · ты' : ''}
              </T>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ marginBottom: space.lg }}>
          <T variant="small">Никто ещё не взял — можно забрать себе.</T>
        </View>
      )}

      {/* Stepping off and handing over both only make sense once you are on it. */}
      {mine && !done ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Отказаться" tone="ghost" style={{ flex: 1 }} onPress={onRelease} />
            <Button
              title="Передать"
              tone="light"
              icon="swap-horizontal-outline"
              style={{ flex: 1 }}
              onPress={() => setHanding((v) => !v)}
            />
          </View>
          {handing ? (
            <Animated.View entering={fadeIn} exiting={fadeOut} style={{ marginTop: space.md }}>
              <T variant="label" style={{ marginBottom: 8 }}>
                Кому передать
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
        <Button title="Редактировать" tone="light" icon="create-outline" style={{ flex: 1 }} onPress={onEdit} />
        <Button title="Удалить" tone="ghost" icon="trash-outline" style={{ flex: 1 }} onPress={onDelete} />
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
