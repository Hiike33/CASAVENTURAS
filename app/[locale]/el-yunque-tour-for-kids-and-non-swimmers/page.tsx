import { createGeoLanding } from '@/components/GeoLanding'

const landing = createGeoLanding('el-yunque-tour-for-kids-and-non-swimmers')

export const revalidate = 60
export const generateMetadata = landing.generateMetadata
export default landing.Page
