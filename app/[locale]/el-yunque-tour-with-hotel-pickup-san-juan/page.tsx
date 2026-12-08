import { createGeoLanding } from '@/components/GeoLanding'
import { localeStaticParams } from '@/lib/seo/static-params'

const landing = createGeoLanding('el-yunque-tour-with-hotel-pickup-san-juan')

export const revalidate = 3600
export const dynamic = 'force-static'

export function generateStaticParams() {
  return localeStaticParams()
}
export const generateMetadata = landing.generateMetadata
export default landing.Page
