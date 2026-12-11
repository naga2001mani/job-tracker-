import { useState } from 'react';
import { Calendar, Plus, Trash2, CheckCircle2, Circle, Clock } from 'lucide-react';
import { PRIORITY_MAP } from '../../constants/statuses';

export default function TaskCalendarRail({
  tasks = [],
  recentActivity = [],
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) {
  const [showInput, setShowInput] = useState(false);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('high');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedDayIdx, setSelectedDayIdx] = useState(3);

  const today = new Date();
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(today.getTime() + (i - 3) * 86400000);
    return {
      idx: i,
      dow: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      iso: d.toISOString().slice(0, 10),
    };
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddTask({ title: title.trim(), priority, dueDate });
    setTitle('');
    setShowInput(false);
  };

  return (
    <aside className="space-y-4">
      {/* Calendar & Tasks widget inspired by Screen 5 */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <Calendar className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">Calendar & Tasks</h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
        </div>

        {/* Mini 7-day strip */}
        <div className="grid grid-cols-7 gap-1 mb-3 text-center">
          {weekDays.map((d) => {
            const active = selectedDayIdx === d.idx;
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => setSelectedDayIdx(d.idx)}
                className={`py-2 rounded-xl text-xs transition-all ${
                  active
                    ? 'bg-slate-900 text-white font-bold shadow-xs'
                    : 'hover:bg-slate-100 text-slate-600'
                }`}
              >
                <div className="text-[10px] opacity-75">{d.dow}</div>
                <div className="mt-0.5">{d.dayNum}</div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowInput(!showInput)}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white py-2 text-xs font-semibold transition-colors mb-4"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add task</span>
        </button>

        {showInput && (
          <form onSubmit={handleSubmit} className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <input
              placeholder="Follow up with recruiter..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInput(false)}
                className="text-xs text-slate-500 px-2 py-1"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 text-white px-3 py-1 text-xs font-semibold"
              >
                Save
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {tasks.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">No tasks scheduled yet.</p>
          ) : (
            tasks.map((task) => {
              const pMeta = PRIORITY_MAP[task.priority] || PRIORITY_MAP.medium;
              return (
                <div
                  key={task._id}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-slate-50"
                >
                  <button
                    type="button"
                    aria-label={`Toggle task ${task.title}`}
                    onClick={() => onToggleTask(task)}
                    className="mt-0.5 text-slate-400 hover:text-emerald-600 shrink-0"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-xs font-medium leading-relaxed ${
                        task.completed ? 'line-through text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${pMeta.badgeClass}`}>
                        {pMeta.label}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete task ${task.title}`}
                    onClick={() => onDeleteTask(task)}
                    className="text-slate-300 hover:text-rose-500 p-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Recent Activity feed inspired by Screen 5 */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center">
            <Clock className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Recent Activity</h3>
        </div>
        {recentActivity.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">Actions you take will appear here.</p>
        ) : (
          <ul className="space-y-2.5 max-h-56 overflow-y-auto">
            {recentActivity.slice(0, 6).map((act) => (
              <li key={act._id} className="text-xs border-l-2 border-indigo-200 pl-2.5 py-0.5">
                <p className="font-medium text-slate-700">{act.summary}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {new Date(act.createdAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
