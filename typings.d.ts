declare module "html2pug" {
  interface Html2PugOptions {
    tabs?: boolean;
    fragment?: boolean;
  }

  function html2pug(html: string, options?: Html2PugOptions): string;

  export default html2pug;
}
