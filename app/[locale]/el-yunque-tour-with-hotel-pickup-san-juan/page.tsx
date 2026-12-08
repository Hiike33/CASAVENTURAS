import { createGeoLanding } from '@/components/GeoLanding'

const landing = createGeoLanding('el-yunque-tour-with-hotel-pickup-san-juan')

export const revalidate = 60
export const generateMetadata = landing.generateMetadata
export default landing.Page
