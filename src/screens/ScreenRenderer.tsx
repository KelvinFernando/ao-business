import { lazy } from 'solid-js'
import type { ScreenDef } from '../flow/registry'
import {
  AboutYouScreen,
  AssistanceScreen,
  NotSupportedScreen,
  PackageScreen,
  PhoneScreen,
  PrequalScreen,
  StartScreen,
} from './Entry'
const AddressScreen = lazy(() => import('./Business'), { export: 'AddressScreen' })
const BusinessDetailsScreen = lazy(() => import('./Business'), { export: 'BusinessDetailsScreen' })
const DocumentsScreen = lazy(() => import('./Business'), { export: 'DocumentsScreen' })
const FindBusinessScreen = lazy(() => import('./Business'), { export: 'FindBusinessScreen' })
const IndustryScreen = lazy(() => import('./Business'), { export: 'IndustryScreen' })
const PeopleScreen = lazy(() => import('./Business'), { export: 'PeopleScreen' })
const PersonScreen = lazy(() => import('./Business'), { export: 'PersonScreen' })
const SigningScreen = lazy(() => import('./Business'), { export: 'SigningScreen' })
const DeclarationsScreen = lazy(() => import('./IdentityTax'), { export: 'DeclarationsScreen' })
const IdvAnotherWayScreen = lazy(() => import('./IdentityTax'), { export: 'IdvAnotherWayScreen' })
const IdvVerifiedScreen = lazy(() => import('./IdentityTax'), { export: 'IdvVerifiedScreen' })
const PersonalInfoScreen = lazy(() => import('./IdentityTax'), { export: 'PersonalInfoScreen' })
const PurposeFundsScreen = lazy(() => import('./IdentityTax'), { export: 'PurposeFundsScreen' })
const TaxResidencyScreen = lazy(() => import('./IdentityTax'), { export: 'TaxResidencyScreen' })
const SafeIdCreditScreen = lazy(() => import('./SafeId'), { export: 'SafeIdCreditScreen' })
const SafeIdFlinksBankScreen = lazy(() => import('./SafeId'), { export: 'SafeIdFlinksBankScreen' })
const SafeIdFlinksScreen = lazy(() => import('./SafeId'), { export: 'SafeIdFlinksScreen' })
const SafeIdLandingScreen = lazy(() => import('./SafeId'), { export: 'SafeIdLandingScreen' })
const SafeIdPhotoScreen = lazy(() => import('./SafeId'), { export: 'SafeIdPhotoScreen' })
const SignerSafeIdScreen = lazy(() => import('./SafeId'), { export: 'SignerSafeIdScreen' })
const AgreementForm = lazy(() => import('./PackageReview'), { export: 'AgreementForm' })
const CompareScreen = lazy(() => import('./PackageReview'), { export: 'CompareScreen' })
const EditBusinessScreen = lazy(() => import('./PackageReview'), { export: 'EditBusinessScreen' })
const NeedsScreen = lazy(() => import('./PackageReview'), { export: 'NeedsScreen' })
const RecommendationScreen = lazy(() => import('./PackageReview'), { export: 'RecommendationScreen' })
const ReviewScreen = lazy(() => import('./PackageReview'), { export: 'ReviewScreen' })
const SignScreen = lazy(() => import('./PackageReview'), { export: 'SignScreen' })
const SubmittedScreen = lazy(() => import('./PackageReview'), { export: 'SubmittedScreen' })
import { OverviewScreen } from './Overview'
import { ConsentForm } from './shared'
const ActionStatusScreen = lazy(() => import('./StatusSigner'), { export: 'ActionStatusScreen' })
const ApprovedStatusScreen = lazy(() => import('./StatusSigner'), { export: 'ApprovedStatusScreen' })
const DeclinedStatusScreen = lazy(() => import('./StatusSigner'), { export: 'DeclinedStatusScreen' })
const ExpiredLinkScreen = lazy(() => import('./StatusSigner'), { export: 'ExpiredLinkScreen' })
const InvitationEmailScreen = lazy(() => import('./StatusSigner'), { export: 'InvitationEmailScreen' })
const NotExpectingScreen = lazy(() => import('./StatusSigner'), { export: 'NotExpectingScreen' })
const ResumeScreen = lazy(() => import('./StatusSigner'), { export: 'ResumeScreen' })
const ReviewStatusScreen = lazy(() => import('./StatusSigner'), { export: 'ReviewStatusScreen' })
const SavedScreen = lazy(() => import('./StatusSigner'), { export: 'SavedScreen' })
const SignerDoneScreen = lazy(() => import('./StatusSigner'), { export: 'SignerDoneScreen' })
const SignerOverviewScreen = lazy(() => import('./StatusSigner'), { export: 'SignerOverviewScreen' })
const SignerPersonalInfoScreen = lazy(() => import('./StatusSigner'), { export: 'SignerPersonalInfoScreen' })
const WaitingStatusScreen = lazy(() => import('./StatusSigner'), { export: 'WaitingStatusScreen' })
export function ScreenRenderer(inputProps: { screen: ScreenDef }) {
  switch (inputProps.screen.id) {
    case '01-0-overview':
      return <OverviewScreen />
    case '02-0-start':
      return <StartScreen />
    case '02-0b-package':
      return <PackageScreen />
    case '02-1-prequal':
      return <PrequalScreen />
    case '02-3-assistance':
      return <AssistanceScreen />
    case '02-4-not-supported':
      return <NotSupportedScreen />
    case '02-5-about-you':
      return <AboutYouScreen />
    case '02-6-verify-phone':
      return <PhoneScreen />
    case '02-7-verify-phone-wrong-code':
      return <PhoneScreen wrong />
    case '04-0-find-business':
      return <FindBusinessScreen />
    case '04-1-business-details':
      return <BusinessDetailsScreen />
    case '04-2-address':
      return <AddressScreen />
    case '04-3-address-manual':
      return <AddressScreen manual />
    case '04-4-industry':
      return <IndustryScreen />
    case '04-5-documents':
      return <DocumentsScreen />
    case '04-6-documents-error':
      return <DocumentsScreen missing />
    case '05-1-people-under':
      return <PeopleScreen variant="under" />
    case '05-1-people-exact':
      return <PeopleScreen variant="exact" />
    case '05-1-people-over':
      return <PeopleScreen variant="over" />
    case '05-2-person':
      return <PersonScreen />
    case '05-3-signing':
      return <SigningScreen />
    case '06-0-personal-info':
      return <PersonalInfoScreen />
    case '06-1-idv-get-ready':
      return <SafeIdLandingScreen />
    case '06-1b-idv-error':
      return <SafeIdLandingScreen variant="error" />
    case '06-1c-idv-one-option':
      return <SafeIdLandingScreen variant="one-option" />
    case '06-2-idv-photo':
      return <SafeIdPhotoScreen />
    case '06-3-idv-credit':
      return <SafeIdCreditScreen />
    case '06-3d-idv-flinks':
      return <SafeIdFlinksScreen />
    case '06-3e-idv-flinks-error':
      return <SafeIdFlinksScreen smsError />
    case '06-3f-idv-flinks-bank':
      return <SafeIdFlinksBankScreen />
    case '06-4-idv-verified':
      return <IdvVerifiedScreen />
    case '06-6-idv-another-way':
      return <IdvAnotherWayScreen />
    case '07-1-tax-residency':
      return <TaxResidencyScreen />
    case '07-2-declarations':
      return <DeclarationsScreen />
    case '07-3-declarations-error':
      return <DeclarationsScreen />
    case '07-4-purpose-funds':
      return <PurposeFundsScreen />
    case '08-1-needs':
      return <NeedsScreen />
    case '08-1b-use-case-opener':
      return <NeedsScreen />
    case '08-2-recommendation':
      return <RecommendationScreen />
    case '08-2b-suggest-hybrid':
      return <RecommendationScreen hybrid />
    case '08-3-compare':
      return <CompareScreen />
    case '09-1-review':
      return <ReviewScreen />
    case '09-2-edit-business':
      return <EditBusinessScreen />
    case '09-3-review-dependency':
      return <ReviewScreen dependency />
    case '09-7-change-impact':
      return <IndustryScreen impact />
    case '09-6-agreement':
      return <SignScreen />
    case '09-5-submit-failed':
      return <SignScreen failed />
    case '09-4-submitted':
      return <SubmittedScreen />
    case '10-1-status-waiting-signer':
      return <WaitingStatusScreen />
    case '10-1b-reminder-sent':
      return <WaitingStatusScreen reminder />
    case '10-2-action-required':
      return <ActionStatusScreen />
    case '10-2b-uploading':
      return <ActionStatusScreen variant="uploading" />
    case '10-2c-upload-failed':
      return <ActionStatusScreen variant="failed" />
    case '10-3-under-review':
      return <ReviewStatusScreen />
    case '10-4-account-open':
      return <ApprovedStatusScreen />
    case '10-5-not-approved':
      return <DeclinedStatusScreen />
    case '11-1-invitation-email':
      return <InvitationEmailScreen />
    case '11-1b-not-expecting':
      return <NotExpectingScreen />
    case '11-2-verify-code':
      return <PhoneScreen signer />
    case '11-2b-link-expired':
      return <ExpiredLinkScreen />
    case '11-3-signer-overview':
      return <SignerOverviewScreen />
    case '11-4-signer-consent':
      return <ConsentForm signer />
    case '11-5-signer-personal-info':
      return <SignerPersonalInfoScreen />
    case '11-6-signer-identity':
      return <SignerSafeIdScreen />
    case '11-7-signer-agreement':
      return <AgreementForm signer />
    case '11-8-signer-done':
      return <SignerDoneScreen />
    case '12-1-leave-dialog':
      return <PersonScreen />
    case '12-2-application-saved':
      return <SavedScreen />
    case '12-7-help-panel':
      return <BusinessDetailsScreen />
    case '12-9-resume-welcome-back':
      return <ResumeScreen />
    default:
      return <StartScreen />
  }
}
