import Customer from './Customer'
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return <Customer slug={slug} />
}
