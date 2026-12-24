import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function badRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 400 });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

function activityFocus(type: string): string {
  const normalized = type.trim().toLowerCase();
  if (['run', 'walk', 'cycle', 'swim'].includes(normalized)) return 'endurance';
  if (['strength', 'weights'].includes(normalized)) return 'strength';
  if (['yoga', 'stretch'].includes(normalized)) return 'mobility';
  return normalized;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) badRequest('Activity details are required');
  const userId = input.userId;
  const teamId = input.teamId;
  const type = input.type;
  const minutes = input.minutes;
  if (!isObjectId(userId) || !isObjectId(teamId)) badRequest('A valid userId and teamId are required');
  if (typeof type !== 'string' || !type.trim()) badRequest('Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) badRequest('Minutes must be a positive number');

  const [userExists, teamExists] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!userExists || !teamExists) badRequest('The specified user and team must exist');

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) badRequest('Team details are required');
  const name = input.name;
  const mascot = input.mascot;
  const members = input.members;
  if (typeof name !== 'string' || !name.trim()) badRequest('Team name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) badRequest('Team mascot is required');
  let memberIds: string[] = [];
  if (members !== undefined) {
    if (!Array.isArray(members)) badRequest('Members must be valid user IDs');
    memberIds = members.filter(isObjectId);
    if (memberIds.length !== members.length) badRequest('Members must be valid user IDs');
  }

  if (memberIds.length > 0) {
    const uniqueMemberIds = [...new Set(memberIds)];
    const existingMembers = await User.countDocuments({ _id: { $in: uniqueMemberIds } });
    if (existingMembers !== uniqueMemberIds.length) badRequest('All team members must exist');
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}


export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: pointsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw Object.assign(new Error('No user found for that email'), { status: 404 });

  const [activities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).lean(),
    Workout.find().lean(),
  ]);
  const goalFocus = typeof user.fitnessGoal === 'string' ? user.fitnessGoal.trim().toLowerCase() : '';
  const latestActivity = activities[0];
  const recentFocus = latestActivity ? activityFocus(latestActivity.type) : '';
  const preferredFoci = [...new Set([goalFocus, recentFocus].filter(Boolean))];
  const orderedWorkouts = workouts
    .map((workout, index) => ({ workout, index }))
    .sort((a, b) => {
      const aPriority = preferredFoci.indexOf(a.workout.focus.toLowerCase());
      const bPriority = preferredFoci.indexOf(b.workout.focus.toLowerCase());
      return (aPriority < 0 ? Number.MAX_SAFE_INTEGER : aPriority) -
        (bPriority < 0 ? Number.MAX_SAFE_INTEGER : bPriority) || a.index - b.index;
    });

  return orderedWorkouts.map(({ workout }) => {
    const focus = workout.focus.toLowerCase();
    const reason = focus === goalFocus
      ? `Recommended to support your ${user.fitnessGoal} goal.`
      : focus === recentFocus && latestActivity
        ? `Recommended based on your recent ${latestActivity.type} activity.`
        : `A ${workout.focus} option to support your training.`;
    return { ...workout, reason };
  });
}

export { User };
