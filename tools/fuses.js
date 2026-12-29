// electron-builder afterPack: switch off the usual ways of opening the app's insides
const path=require('path'), {flipFuses,FuseVersion,FuseV1Options}=require('@electron/fuses');
exports.default=async ctx=>{ const exe=path.join(ctx.appOutDir,ctx.packager.appInfo.productFilename+(ctx.electronPlatformName==='win32'?'.exe':''));
  await flipFuses(exe,{version:FuseVersion.V1,[FuseV1Options.RunAsNode]:false,[FuseV1Options.EnableNodeOptionsEnvironmentVariable]:false,[FuseV1Options.EnableNodeCliInspectArguments]:false,[FuseV1Options.OnlyLoadAppFromAsar]:true}); };
