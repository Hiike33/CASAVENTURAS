import { createGeoLanding } from '@/components/GeoLanding'

const landing = createGeoLanding('el-yunque-tour-comparison')

export const revalidate = 60
export const generateMetadata = landing.generateMetadata
export default landing.Page
