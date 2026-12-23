import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSmsSegments,
  computeAirplaneState,
  computePowerState,
  computeRatTransition,
  formatUncertainty,
  getUncertaintyMeters,
  resolveCarrierName,
  validateResponderInput,
  validateSmsInput,
} from './responderLogic';
import type { ResponderInput, ResponderRecord } from '../types/responder';

const baseResponder: ResponderRecord = {
  id: 1,
  label: 'Test SIM',
  imsi: '510100123456701',
  msisdn: '628119001001',
  subscriber_state: 'assumedIdle',
  ps_subscriber_state: 'attachedReachableForPaging',
  eps_subscriber_state: 'ecmConnected',
  fiveg_subscriber_state: '5GMM-REGISTERED',
  rat: '5G',
  age_of_location: 12,
  ps_aol: 8,
  eps_aol: 4,
  mcc: '510',
  mnc: '10',
  lac: 1204,
  ci: 45210,
  gnbid: '0042A8',
  tai: '510-10-0102',
  lai: '510-10-1204',
  gnb_length: 24,
  longitude: 106.827153,
  latitude: -6.17511,
  type_of_shape: 'Ellipsoid Point with Uncertainty Circle',
  uncertainty_code: 12,
  power_on: true,
  airplane_mode: false,
  updated_at: '2026-12-22T00:00:00.000Z',
};

test('resolveCarrierName maps known PLMNs and falls back cleanly', () => {
  assert.equal(resolveCarrierName('510', '10'), 'Telkomsel');
  assert.equal(resolveCarrierName('525', '01'), 'Singtel');
  assert.equal(resolveCarrierName('999', '01'), 'PLMN 99901');
});

test('computeRatTransition updates network states across 5G -> 3G -> 2G -> 4G', () => {
  const to3g = computeRatTransition(baseResponder, '3G');
  assert.equal(to3g.rat, '3G');
  assert.equal(to3g.eps_subscriber_state, 'emmDeregistered');
  assert.equal(to3g.fiveg_subscriber_state, '5GMM-DEREGISTERED');
  assert.equal(to3g.gnbid, '000000');

  const to2g = computeRatTransition({ ...baseResponder, ...to3g }, '2G');
  assert.equal(to2g.rat, '2G');
  assert.equal(to2g.ps_subscriber_state, 'attachedNotReachableForPaging');

  const to4g = computeRatTransition({ ...baseResponder, ...to2g }, '4G');
  assert.equal(to4g.rat, '4G');
  assert.equal(to4g.eps_subscriber_state, 'ecmConnected');
  assert.equal(to4g.ps_subscriber_state, 'pdpContextActive');
  assert.equal(to4g.fiveg_subscriber_state, '5GMM-DEREGISTERED');
});

test('computePowerState detaches when turned off and reattaches when turned on', () => {
  const off = computePowerState(baseResponder, false);
  assert.equal(off.power_on, false);
  assert.equal(off.subscriber_state, 'netDetNotReachable');
  assert.equal(off.ps_subscriber_state, 'detached');
  assert.equal(off.fiveg_subscriber_state, '5GMM-DEREGISTERED');

  const on = computePowerState({ ...baseResponder, ...off }, true);
  assert.equal(on.power_on, true);
  assert.equal(on.subscriber_state, 'assumedIdle');
  assert.equal(on.fiveg_subscriber_state, '5GMM-REGISTERED');
});

test('computeAirplaneState detaches radios when enabled', () => {
  const airOn = computeAirplaneState(baseResponder, true);
  assert.equal(airOn.airplane_mode, true);
  assert.equal(airOn.subscriber_state, 'detached');
  assert.equal(airOn.eps_subscriber_state, 'emmDeregistered');

  const airOff = computeAirplaneState({ ...baseResponder, ...airOn }, false);
  assert.equal(airOff.airplane_mode, false);
  assert.equal(airOff.fiveg_subscriber_state, '5GMM-REGISTERED');
});

test('uncertainty math follows 3GPP TS 23.032 approximation', () => {
  assert.equal(getUncertaintyMeters(0), 0);
  assert.ok(getUncertaintyMeters(12) > 20 && getUncertaintyMeters(12) < 25);
  assert.equal(formatUncertainty(0), '0 m');
  assert.ok(formatUncertainty(80).endsWith('km'));
});

test('calculateSmsSegments handles empty, single, concat, and unicode text', () => {
  assert.deepEqual(calculateSmsSegments(''), { length: 0, segments: 0, maxPerSegment: 160 });
  assert.deepEqual(calculateSmsSegments('Hello world'), { length: 11, segments: 1, maxPerSegment: 160 });
  assert.equal(calculateSmsSegments('a'.repeat(161)).segments, 2);
  assert.equal(calculateSmsSegments('Halo 😊'.repeat(15)).maxPerSegment, 67);
});

test('validateResponderInput rejects malformed records and accepts valid ones', () => {
  const valid: ResponderInput = {
    label: 'Valid SIM',
    imsi: '510100999888777',
    msisdn: '6281234567890',
    subscriber_state: 'assumedIdle',
    ps_subscriber_state: 'attachedReachableForPaging',
    eps_subscriber_state: 'ecmConnected',
    fiveg_subscriber_state: '5GMM-REGISTERED',
    rat: '5G',
    age_of_location: 5,
    ps_aol: 2,
    eps_aol: 1,
    mcc: '510',
    mnc: '10',
    lac: 1200,
    ci: 34001,
    gnbid: '00ABCD',
    tai: '510-10-0120',
    lai: '510-10-1200',
    gnb_length: 24,
    longitude: 106.82,
    latitude: -6.17,
    type_of_shape: 'Ellipsoid Point',
    uncertainty_code: 10,
  };
  assert.deepEqual(validateResponderInput(valid), {});

  const invalidErrors = validateResponderInput({
    ...valid,
    imsi: '123',
    msisdn: '+62 812',
    mcc: '51',
    gnb_length: 12,
    latitude: 120,
    longitude: -250,
    uncertainty_code: 200,
  });
  assert.ok(invalidErrors.imsi);
  assert.ok(invalidErrors.msisdn);
  assert.ok(invalidErrors.mcc);
  assert.ok(invalidErrors.gnb_length);
  assert.ok(invalidErrors.latitude);
  assert.ok(invalidErrors.longitude);
  assert.ok(invalidErrors.uncertainty_code);
});

test('validateSmsInput enforces MSISDN format and non-empty message', () => {
  assert.deepEqual(validateSmsInput('628119001001', 'Test handover OK'), {});
  assert.ok(validateSmsInput('abc', '').recipient_msisdn);
  assert.ok(validateSmsInput('628119001001', '   ').body);
});
