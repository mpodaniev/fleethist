import SignInForm from './SignInForm'

interface Props {
  searchParams: { error?: string; notice?: string; returnTo?: string; for_uid?: string }
}

export default async function SignInPage({ searchParams }: Props) {
  return <SignInForm {...searchParams} />
}
