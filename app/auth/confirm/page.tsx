import EmailConfirmation from '@/components/email-confirmation';
export const dynamic='force-dynamic';
export const metadata={title:'Confirm your email — Studyflow',robots:{index:false,follow:false},referrer:'no-referrer'};
export default function ConfirmEmail(){return <EmailConfirmation/>;}
