import assert from 'node:assert/strict';

// Operator lane: a person drives TalkBack with the emulator window; the host only
// records and judges. Every function here is pure so the judgement is unit-tested.

const TOUCH = /^\[\s*(\d+)\.(\d{6})\]\s+(?:\/dev\/input\/event\d+:\s+)?EV_ABS\s+ABS_MT_TRACKING_ID\s+([0-9a-f]{8})\s*$/i;

// getevent -t prints uptime seconds; a tracking id other than ffffffff is a finger down.
export function touchDownTimes(kernelLog) {
  return kernelLog.split(/\r?\n/).flatMap(line => {
    const m = TOUCH.exec(line);
    return m && m[3].toLowerCase() !== 'ffffffff' ? [Number(m[1]) * 1000 + Math.floor(Number(m[2]) / 1000)] : [];
  });
}

export const inWindow = (values, start, end) => values.filter(v => v >= start && v <= end);

export function requiredActivations(steps) {
  return steps.filter(step => step.kind === 'activate').length;
}

// A stage passes only when the app confirms the outcome AND the input trail
// shows a person really used touch + TalkBack to get there.
export function judgeOperatorStage({steps, observation, engineTaps, focusEvents, touchDowns, collectorGap}) {
  assert(Array.isArray(steps));
  const activations = requiredActivations(steps);
  const reasons = [];
  if (observation?.assertions_met !== true) reasons.push('App observer did not confirm the stage outcome');
  if (activations > 0) {
    if (engineTaps.length < activations) {
      reasons.push(`Flutter engine saw ${engineTaps.length} TalkBack tap(s), need ${activations}`);
    }
    if (touchDowns.length < activations * 2) {
      reasons.push(`Kernel saw ${touchDowns.length} touch contact(s), need ${activations * 2} (double tap)`);
    }
    if (!focusEvents.length && !collectorGap) reasons.push('No TalkBack accessibility-focus event in this stage');
  }
  return {
    ok: reasons.length === 0,
    reasons,
    evidence: {
      activations_required: activations,
      engine_taps: engineTaps.length,
      touch_contacts: touchDowns.length,
      focus_events: focusEvents.length,
      focus_waiver: activations > 0 && !focusEvents.length && collectorGap ? 'COLLECTOR_HANDOVER_GAP' : null,
    },
  };
}

// Descriptions are for the person; the app oracle remains the only judge.
const keyText = {
  'onboarding-continue-button': 'nút "Tiếp tục" của Onboarding',
  'register-submit-button': 'nút gửi đăng ký',
  'vet-list-card-qa-clinic': 'thẻ phòng khám QA trong danh sách',
  'review-list-open-button': '"Xem danh sách đánh giá" (kéo xuống nếu chưa thấy)',
  'health-reminder-hero': 'thẻ nhắc lịch lớn đầu màn Sức khỏe',
  'reminder-create-save-button': 'nút Lưu của form nhắc lịch',
  'notification-settings-button': 'nút cài đặt thông báo ở đầu màn (kéo lên nếu chưa thấy)',
  'notification-card-qa-health': 'thẻ thông báo "QA health"',
  'rescue-nearby-toggle': 'nút "Mở rộng / Thu gọn 5 ca gần nhất"',
  'rescue-selected-details': 'khung chi tiết ca đang chọn',
  'rescue-selected-close': 'nút đóng khung ca đang chọn',
  'adoption-filter-button': 'nút bộ lọc ở màn Nhận nuôi',
  'adoption-my-requests-button': 'mục "Yêu cầu của tôi"',
  'my-adoption-request-chat-qa-request': 'nút chat của yêu cầu QA',
  'adoption-chat-quick-reply-0': 'gợi ý trả lời nhanh đầu tiên',
  'adoption-chat-send': 'nút Gửi tin nhắn',
  'onboarding-continue-button ': '',
};
const fieldText = {
  'onboarding-pet-name-field': 'ô Tên thú cưng',
  'onboarding-breed-field': 'ô Giống',
  'onboarding-age-field': 'ô Tuổi',
  'register-email-field': 'ô Email',
  'register-phone-field': 'ô Số điện thoại',
  'register-password-field': 'ô Mật khẩu',
  'register-confirm-password-field': 'ô Nhập lại mật khẩu',
  'reminder-create-title-field': 'ô Tiêu đề',
  'adoption-chat-composer': 'ô Viết tin nhắn',
};

export function describeStep(step, secrets = ['FixtureQa1!']) {
  const name = step.label ?? (step.key?.startsWith('rescue-marker-')
    ? 'điểm ca cứu hộ "Bông" trên bản đồ (vuốt phải để tới điểm này)'
    : keyText[step.key] ?? step.key);
  if (step.kind === 'activate') return `Chạm 1 lần vào ${step.label ? `"${name}"` : name} để TalkBack đọc và focus (nếu chưa thấy trên màn: gõ s + Enter ở terminal để vuốt phải, lặp lại tới khi TalkBack đọc đúng tên, màn sẽ tự cuộn); rồi gõ d + Enter ở terminal để CHẠM ĐÚP kích hoạt.`;
  if (step.kind === 'type') {
    const where = fieldText[step.key] ?? step.key;
    const value = secrets.includes(step.value) ? step.value : step.value;
    return step.value === ''
      ? `Click vào ${where} để focus, gõ d + Enter ở terminal để mở; đảm bảo ô đang TRỐNG (xóa nếu có chữ).`
      : `Click vào ${where} để focus, gõ d + Enter ở terminal để mở ô, rồi click lại vào cửa sổ emulator và gõ bằng bàn phím máy tính đúng: ${value}`;
  }
  if (step.kind === 'dismiss') {
    return step.foreground === 'ime' ? 'Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).'
      : 'Đóng hộp thoại/sheet đang mở: nhấn Esc (Back).';
  }
  if (step.kind === 'fixture') return null;
  throw new Error('Unknown step ' + step.kind);
}

export function stageInstruction({journey, stage, sequence, total, screen, steps}) {
  const lines = steps.map(step => describeStep(step)).filter(Boolean);
  return [
    `[${journey}] Stage ${sequence}/${total}: ${stage}  →  màn đích: ${screen}`,
    ...(lines.length ? lines.map((line, i) => `  ${i + 1}. ${line}`) : ['  (Không cần thao tác. Chỉ đợi màn hiện ra, TalkBack có thể đang đọc.)']),
  ].join('\n');
}
