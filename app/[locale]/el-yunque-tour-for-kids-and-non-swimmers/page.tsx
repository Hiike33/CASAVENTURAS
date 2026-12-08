import { createGeoLanding } from '@/components/GeoLanding'
import { localeStaticParams } from '@/lib/seo/static-params'

const landing = createGeoLanding('el-yunque-tour-for-kids-and-non-swimmers')

export const revalidate = 3600
export const dynamic = 'force-static'

export function generateStaticParams() {
  return localeStaticParams()
}
export const generateMetadata = landing.generateMetadata
export default landing.Page
