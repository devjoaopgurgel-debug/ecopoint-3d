import type {NextConfig} from 'next';

const config:NextConfig={
 poweredByHeader:false,
 distDir:process.env.ECOPOINT_LOCAL_DEMO==='true'?'.local/2am-demo/next':'.next',
 outputFileTracingIncludes:{'/[[...asset]]':['./simulator/dist/**/*']},
};
export default config;
