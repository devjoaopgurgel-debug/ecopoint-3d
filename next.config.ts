import type {NextConfig} from 'next';

const config:NextConfig={
 poweredByHeader:false,
 distDir:'.next',
 outputFileTracingIncludes:{'/[[...asset]]':['./simulator/dist/**/*']},
};
export default config;
