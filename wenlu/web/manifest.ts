import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
 return {name:'问路 Wenlu',short_name:'问路',description:'通过问题，连接有经验的人',start_url:'/wenlu',scope:'/wenlu',display:'standalone',background_color:'#f0f2f0',theme_color:'#155b45',icons:[{src:'/favicon.ico',sizes:'any',type:'image/x-icon'}]};
}
