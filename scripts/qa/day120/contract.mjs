import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,ref} from '../day113/reconcile.mjs';
import {FAMILIES} from './baseline.mjs';

export const VIEWPORTS=[[360,800],[430,932]];
export const IME=['P1-01','P1-02','P1-03','P1-04','P1-06','P1-11','P1-13','P2-02','P2-03','P2-06','P2-11','DT-02','DT-06','DT-09'];
const entry=(family,source,markers,policy)=>({family,source:`mobile/lib/features/${source}`,markers,policy});
export const POLICIES=[
 entry('P1-01','onboarding/presentation/onboarding_screen.dart',['PawMateAuthLayout.heroHeight','PawMateAuthLayout.sectionGap','SingleChildScrollView'], 'Width-proportional hero clamped220–310; IME128. Token gaps32/22 yield20/16 in compact/IME; fluid fields and vertical scroll.'),
 entry('P1-02','auth/presentation/login_screen.dart',['PawMateAuthLayout.heroHeight','SingleChildScrollView'],'Width-proportional clinic hero clamped208–300; IME120; fluid full-width form, Wrap account action and scroll.'),
 entry('P1-03','auth/presentation/register_screen.dart',['PawMateAuthLayout.heroHeight','SingleChildScrollView'],'Width-proportional pet hero clamped176–224; IME112; token form rhythm, fluid inputs and scroll.'),
 entry('P1-04','auth/presentation/otp_screen.dart',['PawMateAuthLayout.illustrationSize','SingleChildScrollView','PawMateAuthLayout.sectionGap'],'Width-clamped illustration120–168/IME96; six cells maintain readable control size, flexible gaps and scroll; fixed Confirm.'),
 entry('P1-06','pets/presentation/create_pet_screen.dart',['_ResponsiveFieldGrid','constraints.maxWidth < 340','MaterialTapTargetSize.padded'],'Fluid form width; existing narrow single-column escape for inner width<340; otherwise paired fields. Avatar112; token gaps14; padded species targets48.'),
 entry('P1-11','vets/presentation/vet_detail_screen.dart',['_WriteReviewSheet','SingleChildScrollView','media.viewInsets.bottom'],'Scrollable write-review sheet with safe/IME padding, wrap reasons and images; fixed privacy/submit region; shared typography.'),
 entry('P1-13','health/presentation/add_health_event_screen.dart',['ListView','constraints.maxWidth < 340','keyboardOpen ? 24 : 100'],'Fluid health form; existing date/time stack below inner340 to prevent field squeeze; scroll reserve100/IME24 and fixed Save.'),
 entry('P2-02','rescue/presentation/rescue_create_screen.dart',['ListView','PawMateFixedCtaBar'],'Fluid full-width fields/map; wrap species/media; AppSpacing gutter16 and scroll bottom32; fixed Continue yields to IME.'),
 entry('P2-03','rescue/presentation/rescue_info_form_screen.dart',['ListView','PawMateFixedCtaBar'],'Fluid two-step form; multiline fields/privacy copy wrap; token gutter24 and scroll; fixed Publish/keyboard avoidance.'),
 entry('P2-06','rescue/presentation/rescue_comment_screen.dart',['MediaQuery.viewInsetsOf','SingleChildScrollView','ListView.separated'],'Width-constrained message bubbles and proportional image width; compact composer when IME opens; scroll list, no extra nav on keyboard.'),
 entry('P2-07','rescue/presentation/rescue_status_screen.dart',['SingleChildScrollView','PawMateFixedCtaBar'],'Fluid summary/transition and natural-wrap explanation; fixed Save plus scroll; selected/owner states unchanged.'),
 entry('P2-11','adoption/presentation/adoption_request_form_screen.dart',['ListView','PawMateFixedCtaBar'],'Fluid housing/experience fields and consent text; token gutter16; scroll reserve includes CTA height; fixed Submit.'),
 entry('P2-14','profile/presentation/notification_preferences_screen.dart',['ListView','PawMateFixedCtaBar'],'Fluid grouped settings rows/wrapping descriptions; token gutter16/section16–24; scroll to quiet hours; fixed Save.'),
 entry('P2-15','profile/presentation/privacy_defaults_screen.dart',['ListView','PawMateFixedCtaBar'],'Fluid privacy groups and multiline descriptions; token gutter16/section16–24; bottom32 scroll reserve; fixed Save.'),
 entry('P2-16','profile/presentation/profile_controls_screen.dart',['ListView',"bottomNavCurrentRoute: '/profile'"],'Fluid account/settings cards, natural wrapping, token16 gutter; scroll last destructive row fully above immutable bottom nav.'),
 entry('DT-02','pets/presentation/create_pet_screen.dart',['_ResponsiveFieldGrid','constraints.maxWidth < 340','MaterialTapTargetSize.padded'],'Reuse Pet Create geometry with seeded edit values; preserve current draft, field order, crop and fixed Update;48dp species target.'),
 entry('DT-06','reminders/presentation/reminder_calendar_screen.dart',['visibleSheetHeight','compactControls','reminder-create-save-button'],'Native sheet; compact20/regular24 gutter; dates stack when needed; visible height follows IME; scroll body with separate Save.'),
 entry('DT-07','vets/presentation/vet_detail_screen.dart',['_ReviewListSheet','review-list-scroll'],'Fractional .92 native sheet; gutter24, expanded scroll list; fluid histogram/review rows; no fabricated CTA when pagination exhausted.'),
 entry('DT-08','rescue/presentation/rescue_report_review_sheet.dart',['FractionallySizedBox','SingleChildScrollView','MediaQuery.viewInsetsOf'],'Fractional .94 sheet; gutter24 and intrinsic wrap summary/privacy; full sheet scroll plus keyboard/safe inset; two final actions reachable.'),
 entry('DT-09','rescue/presentation/rescue_location_picker_sheet.dart',['FractionallySizedBox','SingleChildScrollView','MediaQuery.viewInsetsOf'],'Fractional sheet; gutter20; map260/large-text210; fluid manual coordinates/notes and counter; whole form scroll plus IME inset; Confirm/Cancel.'),
 entry('DT-10','adoption/presentation/adoption_swipe_deck_screen.dart',['showModalBottomSheet','SingleChildScrollView'],'Native intrinsic-height sheet; gutter16; choice groups Wrap, fluid actions; scroll escape and SafeArea. No IA change.'),
];
export function auditPolicies(){
 assert.deepEqual(POLICIES.map(p=>p.family),FAMILIES);
 return POLICIES.map(p=>{
   const s=fs.readFileSync(path.join(ROOT,p.source),'utf8');
   for(const marker of p.markers) assert(s.includes(marker),`Missing source rule ${p.family}: ${marker}`);
   assert(!s.includes('Transform.scale('),`Do not blind-scale ${p.family}`);
   return {...p,source:ref(p.source),disposition:'REUSE_EXISTING_CONSTRAINT_AND_TOKEN_RULES',
    typography:'Reuse AppTextStyles/theme; preserve user TextScaler. Do not shrink type or hit targets with viewport ratio.',
    touch_target_min:48,viewport_variation:'No new breakpoint; existing field-stack/wrap escape retained where needed.'};
 });
}
