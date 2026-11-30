export const SUS_RESPONSE_COUNT = 10;

export const createEmptySusResponses = (): (number | null)[] =>
  Array.from({ length: SUS_RESPONSE_COUNT }, () => null);

export const isSusSubmissionReady = ({
  responses,
  questionCount,
  alreadySubmitted,
  hasTarget
}: {
  responses: (number | null)[];
  questionCount: number;
  alreadySubmitted: boolean;
  hasTarget: boolean;
}): boolean =>
  !alreadySubmitted &&
  hasTarget &&
  questionCount === SUS_RESPONSE_COUNT &&
  responses.length === questionCount &&
  responses.every(
    (response) => typeof response === 'number' && Number.isInteger(response) && response >= 1 && response <= 5
  );
