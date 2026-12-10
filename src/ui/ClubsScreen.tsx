import React, { useMemo, useState } from 'react';
import {
  Anchor,
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  LogOut,
  Play,
  Plus,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getTableSkin } from '../data/skins';
import {
  buildClubRosterWithPlayer,
  CLUB_CHEST_TIERS,
  ClubDef,
  ClubEmblemId,
  getDailyClubBounties,
  PRESET_CLUBS,
} from '../modes/clubs';
import { PoolVariant } from '../modes/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button, Card, Chip, Modal, NavRail, TopBar } from './components';

const EMBLEM_OPTIONS: Array<{
  id: ClubEmblemId;
  label: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'crown', label: 'Crown', Icon: Crown },
  { id: 'shield', label: 'Shield', Icon: Shield },
  { id: 'flame', label: 'Flame', Icon: Flame },
  { id: 'anchor', label: 'Anchor', Icon: Anchor },
  { id: 'diamond', label: 'Diamond', Icon: Gem },
];

const ACCENT_SWATCHES = ['#F05A1A', '#1F6B45', '#2B4F7A', '#781423', '#111111'];

function ClubEmblemBadge({
  emblem,
  accent,
  size = 'md',
}: {
  emblem: ClubEmblemId;
  accent: string;
  size?: 'sm' | 'md';
}) {
  const found = EMBLEM_OPTIONS.find((e) => e.id === emblem) ?? EMBLEM_OPTIONS[0];
  const Icon = found.Icon;
  return (
    <div
      className={`${
        size === 'sm' ? 'w-9 h-9 rounded-[12px]' : 'w-11 h-11 rounded-[14px]'
      } flex items-center justify-center text-white shrink-0`}
      style={{ backgroundColor: accent }}
    >
      <Icon className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} strokeWidth={1.85} />
    </div>
  );
}

export const ClubsScreen: React.FC = () => {
  const { navigate, startClubMatch } = useGameStore();
  const prog = useProgressionStore();

  const activeClub = prog.getActiveClub();
  const clubsProg = prog.clubsProgress;

  const availableClubs: ClubDef[] = useMemo(() => {
    return clubsProg.customClub ? [clubsProg.customClub, ...PRESET_CLUBS] : PRESET_CLUBS;
  }, [clubsProg.customClub]);

  const [browsing, setBrowsing] = useState<boolean>(!activeClub);
  const [selectedBrowseId, setSelectedBrowseId] = useState<string>(
    activeClub?.id ?? PRESET_CLUBS[0].id
  );
  const [rightTab, setRightTab] = useState<'bounties' | 'roster'>('bounties');
  const [notice, setNotice] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Create Club modal form state
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newMotto, setNewMotto] = useState('');
  const [newEmblem, setNewEmblem] = useState<ClubEmblemId>('crown');
  const [newAccent, setNewAccent] = useState<string>(ACCENT_SWATCHES[0]);
  const [newVariant, setNewVariant] = useState<PoolVariant>('eightBall');

  const dailyBounties = useMemo(() => getDailyClubBounties(), []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const browseClub =
    availableClubs.find((c) => c.id === selectedBrowseId) ?? availableClubs[0];

  const handleCreateClub = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playWin();
    prog.createCustomClub({
      name: newName,
      tag: newTag,
      motto: newMotto,
      emblem: newEmblem,
      accentColor: newAccent,
      preferredVariant: newVariant,
    });
    setCreateOpen(false);
    setBrowsing(false);
    setNewName('');
    setNewTag('');
    setNewMotto('');
    flashNotice('Club created & joined!');
  };

  const totalClubXp = activeClub ? activeClub.baseMembersXp + clubsProg.clubXp : 0;
  const maxChestXp = CLUB_CHEST_TIERS[CLUB_CHEST_TIERS.length - 1].xpRequired;
  const chestPct = Math.min(100, Math.round((totalClubXp / maxChestXp) * 100));

  const roster = useMemo(
    () =>
      activeClub
        ? buildClubRosterWithPlayer(activeClub, clubsProg.clubXp, prog.stats.wins)
        : [],
    [activeClub, clubsProg.clubXp, prog.stats.wins]
  );

  const showDirectory = !activeClub || browsing;

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 overflow-hidden">
        <TopBar
          title="Pool clubs"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            if (activeClub && browsing) {
              setBrowsing(false);
            } else {
              navigate('menu');
            }
          }}
          rightContent={
            <div className="flex items-center gap-1.5 sm:gap-2">
              {notice && (
                <Chip variant="accent" className="py-1.5 px-2.5 hidden sm:inline-flex">
                  {notice}
                </Chip>
              )}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  setCreateOpen(true);
                }}
                className="press-feedback hit-expand min-h-[40px] px-2.5 sm:px-3 rounded-full bg-white border border-[#ECECEE] text-[12px] font-semibold text-[#111111] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
                <span>Create</span>
                <span className="hidden sm:inline">club</span>
              </button>
              <Chip variant="neutral" className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]">
                <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
              </Chip>
            </div>
          }
        />

        {showDirectory ? (
          /* CLUB DIRECTORY & JOIN VIEW */
          <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:grid landscape:grid-cols-12 landscape:overflow-hidden gap-2.5 custom-scroll">
            <div className="landscape:col-span-5 landscape:h-full portrait:max-h-[240px] portrait:shrink-0 min-h-0 overflow-y-auto custom-scroll pr-0.5 space-y-2">
              {availableClubs.map((club) => {
                const selected = club.id === browseClub.id;
                const isMember = activeClub?.id === club.id;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setSelectedBrowseId(club.id);
                    }}
                    className={`press-feedback w-full text-left rounded-[18px] p-3 h-compact:p-2.5 border transition-colors flex items-center justify-between gap-2.5 cursor-pointer ${
                      selected
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white text-[#111111] border-[#ECECEE] shadow-soft'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ClubEmblemBadge
                        emblem={club.emblem}
                        accent={club.accentColor}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12px] font-bold font-num text-[#F05A1A]">
                            [{club.tag}]
                          </span>
                          <span className="text-[13px] font-semibold truncate">
                            {club.name}
                          </span>
                        </div>
                        <div
                          className={`text-[12px] truncate ${
                            selected ? 'text-white/70' : 'text-[#8A8A8E]'
                          }`}
                        >
                          {club.preferredVariant === 'nineBall' ? '9-Ball' : '8-Ball'} ·{' '}
                          {club.membersCount} members
                        </div>
                      </div>
                    </div>

                    {isMember ? (
                      <Chip variant="accent">Joined</Chip>
                    ) : (
                      <span
                        className={`text-[12px] font-num font-semibold shrink-0 ${
                          selected ? 'text-white/80' : 'text-[#8A8A8E]'
                        }`}
                      >
                        {club.baseMembersXp} XP
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="landscape:col-span-7 landscape:h-full portrait:shrink-0 min-h-0 flex flex-col gap-2.5 landscape:overflow-hidden">
              <div className="rounded-[20px] bg-[#111111] text-white p-3.5 sm:p-4 h-compact:p-3 space-y-3 shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ClubEmblemBadge emblem={browseClub.emblem} accent={browseClub.accentColor} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-white/12 text-[12px] font-num font-bold">
                          {browseClub.tag}
                        </span>
                        <span className="text-[12px] text-white/70 truncate">
                          {browseClub.preferredVariant === 'nineBall' ? '9-Ball focus' : '8-Ball focus'}
                        </span>
                      </div>
                      <h2 className="text-[17px] sm:text-[18px] h-compact:text-[16px] font-bold truncate mt-1">
                        {browseClub.name}
                      </h2>
                    </div>
                  </div>
                  <div className="text-right shrink-0 hidden sm:block">
                    <div className="text-[12px] text-white/60">Club home table</div>
                    <div className="text-[12px] font-semibold">
                      {getTableSkin(browseClub.tableSkinId).name}
                    </div>
                  </div>
                </div>

                <p className="text-[12px] text-white/80 leading-snug">{browseClub.motto}</p>

                <div className="grid grid-cols-3 gap-2 pt-1 border-t border-white/10 text-[12px]">
                  <div>
                    <div className="text-white/60">Captain</div>
                    <div className="font-semibold truncate">{browseClub.captainName}</div>
                  </div>
                  <div>
                    <div className="text-white/60">Roster</div>
                    <div className="font-semibold font-num">{browseClub.membersCount} players</div>
                  </div>
                  <div>
                    <div className="text-white/60">Weekly base XP</div>
                    <div className="font-semibold font-num text-[#F05A1A]">
                      {browseClub.baseMembersXp} XP
                    </div>
                  </div>
                </div>
              </div>

              <Card padding="sm" className="landscape:flex-1 portrait:max-h-[220px] min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
                <div className="text-[13px] font-semibold text-[#111111] shrink-0">
                  Club perks · Earn weekly chests & daily bounties automatically in any mode
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto custom-scroll divide-y divide-[#ECECEE] pr-1">
                  {browseClub.roster.map((m) => (
                    <div
                      key={m.id}
                      className="py-2 flex items-center justify-between gap-2 text-[12px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#111111] truncate">{m.name}</span>
                        <span className="text-[12px] px-2 py-0.5 rounded-full bg-[#F4F4F6] text-[#8A8A8E]">
                          {m.role}
                        </span>
                      </div>
                      <span className="font-num text-[#8A8A8E] shrink-0">{m.wins} wins</span>
                    </div>
                  ))}
                </div>
              </Card>

              <div className="shrink-0 flex items-center justify-end gap-2">
                {activeClub && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setBrowsing(false);
                    }}
                    className="min-h-[44px]"
                  >
                    Back to my club
                  </Button>
                )}
                <Button
                  variant="primary"
                  disabled={activeClub?.id === browseClub.id}
                  onClick={() => {
                    soundEngine.playWin();
                    prog.joinClub(browseClub.id);
                    setBrowsing(false);
                    flashNotice(`Joined ${browseClub.name}`);
                  }}
                  className="min-h-[44px]"
                >
                  {activeClub?.id === browseClub.id ? 'Already a member' : `Join ${browseClub.tag}`}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          /* ACTIVE CLUB HUB VIEW */
          <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:grid landscape:grid-cols-12 landscape:overflow-hidden gap-2.5 custom-scroll">
            {/* Left Column: Club Identity + Weekly Chests + Sparring CTA */}
            <div className="landscape:col-span-6 landscape:h-full portrait:shrink-0 min-h-0 flex flex-col gap-2.5 h-compact:gap-2 landscape:overflow-hidden">
              <div className="rounded-[20px] bg-[#111111] text-white p-3.5 h-compact:p-3 space-y-2.5 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClubEmblemBadge
                      emblem={activeClub.emblem}
                      accent={activeClub.accentColor}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full bg-[#F05A1A] text-white text-[12px] font-bold font-num">
                          {activeClub.tag}
                        </span>
                        <span className="text-[12px] text-white/70 truncate">
                          Your XP: <strong className="text-white font-num">{clubsProg.clubXp}</strong>
                        </span>
                      </div>
                      <h2 className="text-[16px] font-bold truncate mt-0.5">{activeClub.name}</h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        setBrowsing(true);
                      }}
                      className="press-feedback hit-expand min-h-[40px] px-2.5 rounded-full bg-white/12 hover:bg-white/20 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Switch
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        prog.leaveClub();
                        setBrowsing(true);
                      }}
                      aria-label="Leave club"
                      className="press-feedback w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 cursor-pointer shrink-0"
                      title="Leave club"
                    >
                      <LogOut className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                  <div className="text-[12px] text-white/75 truncate">
                    {activeClub.preferredVariant === 'nineBall' ? '9-Ball' : '8-Ball'} ·{' '}
                    {getTableSkin(activeClub.tableSkinId).name}
                  </div>
                  <Button
                    variant="primary"
                    icon={<Play className="w-3.5 h-3.5 fill-white" strokeWidth={1.75} />}
                    onClick={() => {
                      soundEngine.playUiTap();
                      startClubMatch();
                    }}
                    className="min-h-[44px] px-3.5 text-[12px] shrink-0 w-full sm:w-auto"
                  >
                    Spar vs Captain
                  </Button>
                </div>
              </div>

              {/* Weekly Club Chests */}
              <Card padding="sm" className="landscape:flex-1 min-h-0 flex flex-col justify-between gap-2 landscape:overflow-hidden">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-[#F05A1A]" strokeWidth={1.75} />
                    <h3 className="text-[14px] font-semibold text-[#111111]">Weekly club chest</h3>
                  </div>
                  <span className="text-[12px] font-num font-semibold text-[#111111]">
                    {totalClubXp}/{maxChestXp} XP
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#F2F2F4] overflow-hidden shrink-0">
                  <div
                    className="h-full rounded-full bg-[#F05A1A] transition-all"
                    style={{ width: `${chestPct}%` }}
                  />
                </div>

                <div className="landscape:flex-1 min-h-0 grid grid-cols-2 gap-2 landscape:overflow-y-auto custom-scroll pr-0.5">
                  {CLUB_CHEST_TIERS.map((tier) => {
                    const unlocked = totalClubXp >= tier.xpRequired;
                    const claimed = clubsProg.claimedChestIds.includes(tier.id);
                    return (
                      <div
                        key={tier.id}
                        className={`rounded-[14px] p-2.5 border flex flex-col justify-between gap-1.5 ${
                          claimed
                            ? 'bg-[#F9F9FB] border-[#ECECEE]'
                            : unlocked
                            ? 'bg-[#FFF1EA]/65 border-[#F05A1A]/35'
                            : 'bg-white border-[#ECECEE]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[12px] font-semibold text-[#111111] truncate">
                            {tier.name}
                          </span>
                          <span className="text-[12px] font-num text-[#8A8A8E] shrink-0">
                            {tier.xpRequired} XP
                          </span>
                        </div>

                        <div className="text-[12px] font-num text-[#8A8A8E] truncate">
                          +{tier.coins} coins
                          {tier.spinTokens > 0 ? ` · +${tier.spinTokens} spin` : ''}
                          {tier.boostPacks > 0 ? ` · +${tier.boostPacks} 2x` : ''}
                        </div>

                        {claimed ? (
                          <div className="min-h-[38px] px-2 rounded-full bg-[#ECECEE] text-[#8A8A8E] text-[12px] font-semibold inline-flex items-center justify-center gap-1">
                            <Check className="w-3.5 h-3.5" strokeWidth={2} />
                            Claimed
                          </div>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playUiTap();
                              if (prog.claimClubChest(tier.id)) {
                                soundEngine.playWin();
                                flashNotice(`Opened ${tier.name}!`);
                              }
                            }}
                            className="press-feedback hit-expand min-h-[38px] px-2 rounded-full bg-[#F05A1A] text-white text-[12px] font-semibold cursor-pointer"
                          >
                            Open chest
                          </button>
                        ) : (
                          <div className="min-h-[38px] px-2 rounded-full bg-[#F4F4F6] text-[#8A8A8E] text-[12px] font-medium inline-flex items-center justify-center">
                            Need {tier.xpRequired - totalClubXp} XP
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>

            {/* Right Column: Daily Bounties / Roster Tabs */}
            <Card padding="none" className="landscape:col-span-6 landscape:h-full portrait:shrink-0 min-h-0 flex flex-col landscape:overflow-hidden">
              <div className="px-3 py-2 border-b border-[#ECECEE] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1 p-1 rounded-full bg-[#F4F4F6]">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setRightTab('bounties');
                    }}
                    className={`hit-expand min-h-[36px] px-3 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                      rightTab === 'bounties'
                        ? 'bg-[#111111] text-white'
                        : 'text-[#8A8A8E] hover:text-[#111111]'
                    }`}
                  >
                    Daily bounties
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setRightTab('roster');
                    }}
                    className={`hit-expand min-h-[36px] px-3 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                      rightTab === 'roster'
                        ? 'bg-[#111111] text-white'
                        : 'text-[#8A8A8E] hover:text-[#111111]'
                    }`}
                  >
                    Roster ({roster.length})
                  </button>
                </div>

                <span className="text-[12px] text-[#8A8A8E] hidden lg:inline">
                  Updates every match
                </span>
              </div>

              <div className="landscape:flex-1 min-h-0 landscape:overflow-y-auto custom-scroll p-3 space-y-2">
                {rightTab === 'bounties'
                  ? dailyBounties.map((b) => {
                      const val =
                        b.metric === 'wins'
                          ? clubsProg.dailyStats.wins
                          : b.metric === 'balls'
                          ? clubsProg.dailyStats.balls
                          : b.metric === 'matches'
                          ? clubsProg.dailyStats.matches
                          : clubsProg.dailyStats.maxStreak;
                      const clamped = Math.min(b.target, val);
                      const pct = Math.round((clamped / b.target) * 100);
                      const ready = val >= b.target;
                      const claimed = clubsProg.claimedBountyIds.includes(b.id);

                      return (
                        <div
                          key={b.id}
                          className="rounded-[16px] bg-[#F9F9FB] border border-[#ECECEE] p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold text-[#111111]">
                                {b.title}
                              </div>
                              <div className="text-[12px] text-[#8A8A8E]">{b.description}</div>
                            </div>

                            {claimed ? (
                              <Chip variant="neutral">Claimed</Chip>
                            ) : ready ? (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playUiTap();
                                  if (prog.claimClubBounty(b.id)) {
                                    soundEngine.playWin();
                                    flashNotice(`+${b.rewardCoins} coins · +${b.rewardXp} XP`);
                                  }
                                }}
                                className="press-feedback hit-expand min-h-[38px] px-3 rounded-full bg-[#F05A1A] text-white text-[12px] font-semibold cursor-pointer shrink-0"
                              >
                                Claim
                              </button>
                            ) : (
                              <span className="text-[12px] font-num font-semibold text-[#111111] shrink-0">
                                {clamped}/{b.target}
                              </span>
                            )}
                          </div>

                          <div className="space-y-1">
                            <div className="h-1.5 w-full rounded-full bg-white overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#F05A1A] transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="text-[12px] font-num text-[#8A8A8E]">
                              Reward: +{b.rewardCoins} coins · +{b.rewardXp} club XP
                            </div>
                          </div>
                        </div>
                      );
                    })
                  : roster.map((member, idx) => (
                      <div
                        key={member.id}
                        className={`rounded-[14px] px-3 py-2.5 border flex items-center justify-between gap-2 ${
                          member.isPlayer
                            ? 'bg-[#FFF1EA]/70 border-[#F05A1A]/35'
                            : 'bg-[#F9F9FB] border-[#ECECEE]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-white border border-[#ECECEE] text-[12px] font-num font-bold text-[#111111] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#111111] truncate">
                              {member.name}
                            </div>
                            <div className="text-[12px] text-[#8A8A8E]">
                              {member.role} · {member.wins} wins
                            </div>
                          </div>
                        </div>
                        <span className="text-[12px] font-num font-semibold text-[#F05A1A] shrink-0">
                          {member.weeklyXp} XP
                        </span>
                      </div>
                    ))}
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Create Club Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a pool club"
        maxWidthClass="max-w-lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="create-club-form">
              Create & join
            </Button>
          </div>
        }
      >
        <form id="create-club-form" onSubmit={handleCreateClub} className="grid grid-cols-12 gap-2.5">
          <div className="col-span-12 sm:col-span-8">
            <label className="text-[12px] font-medium text-[#8A8A8E] block mb-1">
              Club name
            </label>
            <input
              type="text"
              maxLength={28}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Apex Billiards"
              className="w-full min-h-[44px] px-3 rounded-[12px] bg-[#F4F4F6] border border-[#ECECEE] text-[13px] text-[#111111] focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div className="col-span-12 sm:col-span-4">
            <label className="text-[12px] font-medium text-[#8A8A8E] block mb-1">
              Tag (2–4)
            </label>
            <input
              type="text"
              maxLength={4}
              value={newTag}
              onChange={(e) => setNewTag(e.target.value.toUpperCase())}
              placeholder="APX"
              className="w-full min-h-[44px] px-3 rounded-[12px] bg-[#F4F4F6] border border-[#ECECEE] text-[13px] font-num uppercase text-[#111111] focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div className="col-span-12">
            <label className="text-[12px] font-medium text-[#8A8A8E] block mb-1">
              Club motto
            </label>
            <input
              type="text"
              maxLength={72}
              value={newMotto}
              onChange={(e) => setNewMotto(e.target.value)}
              placeholder="Clean runs, smart safeties, daily frames."
              className="w-full min-h-[44px] px-3 rounded-[12px] bg-[#F4F4F6] border border-[#ECECEE] text-[13px] text-[#111111] focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div className="col-span-12 sm:col-span-6">
            <label className="text-[12px] font-medium text-[#8A8A8E] block mb-1">Emblem</label>
            <div className="flex items-center gap-2 flex-wrap">
              {EMBLEM_OPTIONS.map(({ id, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setNewEmblem(id)}
                  className={`w-11 h-11 rounded-[12px] flex items-center justify-center cursor-pointer border ${
                    newEmblem === id
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-[#F4F4F6] text-[#8A8A8E] border-[#ECECEE]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.75} />
                </button>
              ))}
            </div>
          </div>

          <div className="col-span-12 sm:col-span-6 space-y-2">
            <div>
              <label className="text-[12px] font-medium text-[#8A8A8E] block mb-1">
                Badge color
              </label>
              <div className="flex items-center gap-2.5 flex-wrap">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setNewAccent(hex)}
                    className={`hit-expand w-8 h-8 rounded-full cursor-pointer border-2 ${
                      newAccent === hex ? 'border-[#111111] scale-110' : 'border-white'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="text-[12px] font-medium text-[#8A8A8E] block mb-1">
                Format
              </label>
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F4F4F6]">
                {(['eightBall', 'nineBall'] as PoolVariant[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setNewVariant(v)}
                    className={`hit-expand min-h-[36px] px-3 rounded-full text-[12px] font-semibold cursor-pointer ${
                      newVariant === v ? 'bg-[#111111] text-white' : 'text-[#8A8A8E]'
                    }`}
                  >
                    {v === 'eightBall' ? '8-Ball' : '9-Ball'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
