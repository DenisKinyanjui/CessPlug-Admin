import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2, Search, Users } from 'lucide-react';
import { getAllUsers } from '../../../services/adminApi';
import {
  addMembersToChama,
  createChama,
  getChamaById,
  replaceChamaMembers,
  updateChama,
  type ChamaMemberInput,
} from '../../../services/chamaApi';

interface ChamaFormData {
  name: string;
  description: string;
  weeklyContribution: string;
}

const MAX_MEMBERS = 10;

interface SearchUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
}

interface SelectedMember extends SearchUser {
  position: number;
}

const steps = ['Create Chama', 'Add Members', 'Review'];

const CreateChama = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(isEdit);
  const [usersLoading, setUsersLoading] = useState(false);
  const [error, setError] = useState('');
  const [chamaId, setChamaId] = useState('');
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<SelectedMember[]>([]);
  const [chamaStatus, setChamaStatus] = useState<'draft' | 'active' | 'paused' | 'completed'>('draft');
  const [formData, setFormData] = useState<ChamaFormData>({
    name: '',
    description: '',
    weeklyContribution: '',
  });

  useEffect(() => {
    if (!isEdit || !id) return;

    setEditLoading(true);
    let active = true;
    getChamaById(id)
      .then((response) => {
        if (!active) return;
        const chama = response.chama;
        setFormData({
          name: chama.name || '',
          description: chama.description || '',
          weeklyContribution: (chama.weeklyContribution ?? '').toString(),
        });
        setChamaId(id);
        setChamaStatus(chama.status);
        setSelectedMembers((chama.members || []).map((member: any) => {
          const user = member.userId;
          return {
            _id: typeof user === 'object' ? user._id : member.userId,
            name: typeof user === 'object' ? user.name || 'Unknown' : 'Unknown',
            email: typeof user === 'object' ? user.email || '' : '',
            phone: typeof user === 'object' ? user.phone : undefined,
            position: Number(member.position),
          };
        }));
      })
      .catch((err: any) => {
        if (active) setError(err.message || 'Failed to load chama details');
      })
      .finally(() => {
        if (active) setEditLoading(false);
      });

    return () => { active = false; };
  }, [isEdit, id]);

  useEffect(() => {
    if (step !== 2 || !chamaId) return undefined;

    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        setUsersLoading(true);
        const response = await getAllUsers({
          search: search.trim() || undefined,
          role: 'user',
          isActive: true,
          page: 1,
          limit: 25,
        });
        if (active) setUsers(response.data.users as SearchUser[]);
      } catch (err: any) {
        if (active) setError(err.message || 'Could not load matching users');
      } finally {
        if (active) setUsersLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [step, chamaId, search]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleCreateGroup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Group name is required');
      return;
    }
    if (Number(formData.weeklyContribution) < 100) {
      setError('Weekly contribution must be at least KES 100');
      return;
    }
    try {
      setLoading(true);
      const requestData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        weeklyContribution: Number(formData.weeklyContribution),
      };

      const response = isEdit && id
        ? await updateChama(id, requestData)
        : await createChama(requestData);
      const createdId = isEdit && id ? id : response.data?._id;
      if (!response.success || !createdId) {
        throw new Error(response.message || 'Chama was saved but its ID was not returned');
      }

      setChamaId(createdId);
      setStep(2);
    } catch (err: any) {
      setError(err.message || 'Failed to create chama group');
    } finally {
      setLoading(false);
    }
  };

  const toggleMember = (user: SearchUser) => {
    setError('');
    if (chamaStatus === 'active' || chamaStatus === 'completed') {
      setError(`Members are locked while this chama is ${chamaStatus}`);
      return;
    }
    const existing = selectedMembers.find((member) => member._id === user._id);
    if (existing) {
      setSelectedMembers((previous) => previous.filter((member) => member._id !== user._id));
      return;
    }

    if (selectedMembers.length >= MAX_MEMBERS) {
      setError(`This chama can have at most ${MAX_MEMBERS} members`);
      return;
    }

    const occupiedPositions = new Set(selectedMembers.map((member) => member.position));
    const nextPosition = Array.from({ length: MAX_MEMBERS }, (_, index) => index + 1)
      .find((position) => !occupiedPositions.has(position));
    if (!nextPosition) return;

    setSelectedMembers((previous) => [...previous, { ...user, position: nextPosition }]);
  };

  const updatePosition = (userId: string, position: number) => {
    if (chamaStatus === 'active' || chamaStatus === 'completed') return;
    setSelectedMembers((previous) => previous.map((member) =>
      member._id === userId ? { ...member, position } : member
    ));
  };

  const handleReview = () => {
    setError('');
    if (selectedMembers.length < 2) {
      setError('Add at least two members before reviewing the chama');
      return;
    }
    setStep(3);
  };

  const handleFinish = async () => {
    setError('');
    try {
      setLoading(true);
      const members: ChamaMemberInput[] = selectedMembers.map(({ _id, position }) => ({
        userId: _id,
        position,
      }));
      if (isEdit && chamaStatus !== 'active' && chamaStatus !== 'completed') {
        await replaceChamaMembers(chamaId, members);
      } else {
        await addMembersToChama(chamaId, members);
      }
      navigate(`/admin/chamas/${chamaId}`);
    } catch (err: any) {
      setError(err.message || 'Could not add members. Your draft chama is saved; retry to finish.');
    } finally {
      setLoading(false);
    }
  };

  const weeklyContribution = Number(formData.weeklyContribution) || 0;
  const estimatedCycleTotal = weeklyContribution * selectedMembers.length;

  if (isEdit && editLoading) {
    return (
      <div className="mx-auto max-w-4xl p-4 sm:p-6">
        <div className="flex min-h-64 items-center justify-center rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 text-gray-600">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            Loading chama details...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate('/admin/chamas')}
          className="rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
          aria-label="Back to chamas"
        >
          <ArrowLeft size={22} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit Chama' : 'Create Chama'}</h1>
          <p className="mt-1 text-sm text-gray-600">Set up the group, assign members, and review its schedule.</p>
        </div>
      </div>

      <ol className="grid grid-cols-3 border-b border-gray-200" aria-label="Chama setup progress">
        {steps.map((label, index) => {
          const stepNumber = index + 1;
          const completed = stepNumber < step;
          const current = stepNumber === step;
          return (
            <li key={label} className={`border-b-2 px-2 pb-3 text-center text-sm ${
              current ? 'border-blue-600 font-semibold text-blue-700' :
              completed ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500'
            }`} aria-current={current ? 'step' : undefined}>
              <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold">
                {completed ? <Check size={14} /> : stepNumber}
              </span>
              {label}
            </li>
          );
        })}
      </ol>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {step === 1 && (
        <form onSubmit={handleCreateGroup} className="space-y-6 rounded-lg border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <div>
            <label htmlFor="chama-name" className="mb-2 block text-sm font-medium text-gray-700">Group Name *</label>
            <input
              id="chama-name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              maxLength={100}
              required
              disabled={isEdit && (chamaStatus === 'active' || chamaStatus === 'completed')}
              placeholder="e.g., Nairobi Savers Circle"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="chama-description" className="mb-2 block text-sm font-medium text-gray-700">Description</label>
            <textarea
              id="chama-description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={3}
              maxLength={500}
              disabled={isEdit && (chamaStatus === 'active' || chamaStatus === 'completed')}
              placeholder="Purpose or notes about this group"
              className="w-full resize-y rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="weekly-contribution" className="mb-2 block text-sm font-medium text-gray-700">Weekly Contribution (KES) *</label>
            <input
              id="weekly-contribution"
              type="number"
              name="weeklyContribution"
              value={formData.weeklyContribution}
              onChange={handleInputChange}
              min="100"
              step="100"
              required
              disabled={isEdit && (chamaStatus === 'active' || chamaStatus === 'completed')}
              placeholder="e.g., 5000"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {isEdit && (chamaStatus === 'active' || chamaStatus === 'completed') && (
            <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              This chama is {chamaStatus}. Details and member positions are locked.
            </div>
          )}
          <div className="flex justify-end border-t border-gray-200 pt-5">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {loading ? (isEdit ? 'Saving details...' : 'Creating draft...') : (isEdit ? 'Save & Add Members' : 'Create & Add Members')}
              {!loading && <ArrowRight size={17} />}
            </button>
          </div>
        </form>
      )}

      {step === 2 && (
        <section className="space-y-5 rounded-lg border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Add Members</h2>
              <p className="mt-1 text-sm text-gray-600">Select at least two active customers. Positions are assigned automatically and can be changed.</p>
            </div>
            <p className="text-sm font-medium text-gray-700">{selectedMembers.length} / {MAX_MEMBERS} selected</p>
          </div>

          <label className="relative block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email, or phone"
              disabled={isEdit && (chamaStatus === 'active' || chamaStatus === 'completed')}
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-700">Matching customers</h3>
              <div className="max-h-80 overflow-y-auto rounded-lg border border-gray-200">
                {usersLoading ? (
                  <div className="flex items-center justify-center gap-2 p-8 text-sm text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin" /> Searching customers...
                  </div>
                ) : users.length === 0 ? (
                  <p className="p-6 text-center text-sm text-gray-500">No matching active customers.</p>
                ) : users.map((user) => {
                  const selected = selectedMembers.some((member) => member._id === user._id);
                  const atCapacity = selectedMembers.length >= MAX_MEMBERS;
                  return (
                    <button
                      key={user._id}
                      type="button"
                      onClick={() => toggleMember(user)}
                      disabled={(!selected && atCapacity) || (isEdit && (chamaStatus === 'active' || chamaStatus === 'completed'))}
                      aria-pressed={selected}
                      className="flex w-full items-center gap-3 border-b border-gray-100 px-4 py-3 text-left last:border-b-0 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${selected ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300 text-transparent'}`}>
                        {selected && <Check size={13} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-gray-900">{user.name}</span>
                        <span className="block truncate text-xs text-gray-500">{user.email}{user.phone ? ` · ${user.phone}` : ''}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-gray-500">Showing up to 25 matches. Refine the search to find other customers.</p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-700">Selected members</h3>
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {selectedMembers.length === 0 ? (
                  <div className="flex min-h-32 flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500">
                    <Users className="mb-2 h-5 w-5 text-gray-400" />
                    Choose customers from the search results.
                  </div>
                ) : selectedMembers.map((member) => (
                  <div key={member._id} className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">{member.name}</p>
                      <p className="truncate text-xs text-gray-500">{member.email}</p>
                    </div>
                    <label className="flex shrink-0 items-center gap-2 text-xs text-gray-600">
                      Position
                      <select
                        value={member.position}
                        onChange={(event) => updatePosition(member._id, Number(event.target.value))}
                        aria-label={`Position for ${member.name}`}
                        disabled={isEdit && (chamaStatus === 'active' || chamaStatus === 'completed')}
                        className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900"
                      >
                        {Array.from({ length: MAX_MEMBERS }, (_, index) => index + 1).map((position) => {
                          const occupied = selectedMembers.some((other) => other._id !== member._id && other.position === position);
                          return <option key={position} value={position} disabled={occupied}>#{position}{occupied ? ' (taken)' : ''}</option>;
                        })}
                      </select>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse justify-between gap-3 border-t border-gray-200 pt-5 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate(`/admin/chamas/${chamaId}`)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
            >
              Save Draft & Exit
            </button>
            <button
              type="button"
              onClick={handleReview}
              disabled={usersLoading || selectedMembers.length < 2}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Review Chama <ArrowRight size={17} />
            </button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="space-y-6 rounded-lg border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Review Chama</h2>
            <p className="mt-1 text-sm text-gray-600">Confirm the contribution schedule and turn order before saving members.</p>
          </div>

          <dl className="grid gap-4 rounded-lg bg-gray-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div><dt className="text-xs text-gray-500">Group</dt><dd className="mt-1 truncate font-semibold text-gray-900">{formData.name}</dd></div>
            <div><dt className="text-xs text-gray-500">Weekly contribution</dt><dd className="mt-1 font-semibold text-gray-900">KES {weeklyContribution.toLocaleString()}</dd></div>
            <div><dt className="text-xs text-gray-500">Members / weeks</dt><dd className="mt-1 font-semibold text-gray-900">{selectedMembers.length} weeks</dd></div>
            <div><dt className="text-xs text-gray-500">Total cycle contributions</dt><dd className="mt-1 font-semibold text-gray-900">KES {estimatedCycleTotal.toLocaleString()}</dd></div>
          </dl>

          <div className="overflow-hidden rounded-lg border border-gray-200">
            <div className="grid grid-cols-[5rem_minmax(0,1fr)] bg-gray-50 px-4 py-2.5 text-xs font-semibold uppercase text-gray-500">
              <span>Week</span><span>Member</span>
            </div>
            <ol className="divide-y divide-gray-100">
              {[...selectedMembers].sort((a, b) => a.position - b.position).map((member, index) => (
                <li key={member._id} className="grid grid-cols-[5rem_minmax(0,1fr)] items-center px-4 py-3 text-sm">
                  <span className="font-medium text-blue-700">Week {index + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-gray-900">{member.name}</span>
                    <span className="block truncate text-xs text-gray-500">{member.email}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <p className="text-sm text-gray-600">The chama will be saved as a draft. You can activate it after reviewing the members and positions.</p>

          <div className="flex flex-col-reverse justify-between gap-3 border-t border-gray-200 pt-5 sm:flex-row">
            <button
              type="button"
              onClick={() => { setError(''); setStep(2); }}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <ArrowLeft size={17} /> Edit Members
            </button>
            <button
              type="button"
              onClick={handleFinish}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check size={17} />}
              {loading ? 'Saving members...' : 'Save Chama & Members'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export default CreateChama;
