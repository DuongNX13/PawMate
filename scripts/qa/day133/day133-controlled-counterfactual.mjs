const legacyPerProcessLimit = 10;

function legacyInstance() {
  let consumed = 0;
  return {
    consume() {
      if (consumed >= legacyPerProcessLimit) return false;
      consumed += 1;
      return true;
    },
  };
}

const firstInstance = legacyInstance();
const secondInstance = legacyInstance();
const acceptedAcrossTwoInstances = [
  ...Array.from({ length: 10 }, () => firstInstance.consume()),
  secondInstance.consume(),
].filter(Boolean).length;

const perProcessQuotaBypass = acceptedAcrossTwoInstances === 11;

async function legacyProviderCall(provider) {
  return provider();
}

const providerObservation = await Promise.race([
  legacyProviderCall(() => new Promise(() => {})).then(() => 'resolved'),
  new Promise((resolve) => setTimeout(() => resolve('still-pending'), 25)),
]);
const providerWaitIsUnbounded = providerObservation === 'still-pending';

const result = {
  schemaVersion: 1,
  kind: 'controlled_mutation',
  mutations: {
    perProcessQuotaInsteadOfDistributed: {
      acceptedAcrossTwoInstances,
      expectedMaximum: 10,
      defectReproduced: perProcessQuotaBypass,
    },
    providerCallWithoutDeadline: {
      observedAfterMs: 25,
      state: providerObservation,
      defectReproduced: providerWaitIsUnbounded,
    },
  },
  verdict:
    perProcessQuotaBypass && providerWaitIsUnbounded
      ? 'RED_DEFECT_REPRODUCED'
      : 'COUNTERFACTUAL_DID_NOT_REPRODUCE',
};

process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
process.exit(result.verdict === 'RED_DEFECT_REPRODUCED' ? 1 : 0);
