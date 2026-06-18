const KNOCKOUT_STAGE_LABELS: Record<string, string> = {
  'round of 32': 'Round of 32',
  'round of 16': 'Round of 16',
  'last 16': 'Round of 16',
  'last_16': 'Round of 16',
  'quarter final': 'Quarter Final',
  'quarter-final': 'Quarter Final',
  'quarter finals': 'Quarter Final',
  'quarter-finals': 'Quarter Final',
  'semi final': 'Semi Final',
  'semi-final': 'Semi Final',
  'semi finals': 'Semi Final',
  'semi-finals': 'Semi Final',
  final: 'Final',
  'third place': 'Third Place',
  'third place play-off': 'Third Place',
};

function normalizeStage(stage: string): string {
  return stage.trim().toLowerCase().replace(/_/g, ' ');
}

function isGroupStage(stage: string): boolean {
  const normalized = normalizeStage(stage);

  return normalized === 'group stage' || normalized.startsWith('group ');
}

export function formatMatchStageLabel(stage: string): string {
  const normalized = normalizeStage(stage);

  if (isGroupStage(stage)) {
    return 'GROUP STAGE';
  }

  for (const [key, label] of Object.entries(KNOCKOUT_STAGE_LABELS)) {
    if (normalized === key || normalized.includes(key)) {
      return label;
    }
  }

  return stage
    .split(/[\s_-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
