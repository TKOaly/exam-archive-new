import { redirect } from 'next/navigation'
import { LOGOUT_REDIRECT_URL } from '@lib/csp'

export const GET = async (
  _req: Request,
  { params }: RouteContext<'/auth/callback/[mode]'>
) => {
  if ((await params).mode === 'out') {
    return new Response(null, {
      status: 302,
      headers: { Location: LOGOUT_REDIRECT_URL }
    })
  }

  redirect('/')
}
