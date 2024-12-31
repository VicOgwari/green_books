// import React, { useEffect, useState } from 'react';
// import { Pane } from 'https://cdn.skypack.dev/tweakpane';
// import gsap from 'https://cdn.skypack.dev/gsap@3.12.0';
// import Draggable from 'https://cdn.skypack.dev/gsap@3.12.0/Draggable';
// import '../Pages/SignIn.css'

// const SignIn = () => {
//   const [config, setConfig] = useState({
//     inset: 'center',
//     theme: 'system',
//   });

//   useEffect(() => {
   

  

//     const sync = () => {
//       document.documentElement.dataset.theme = config.theme;
//       document.documentElement.style.setProperty('--inset', config.inset);
//     };

//     sync();


//     gsap.registerPlugin(Draggable);
//     Draggable.create('.sign-in', {
//       type: 'top,left',
//       allowEventDefault: true,
//     });

   
//   }, [config]);

//   return (
//     <div>
//       <button className="sign-in" popovertarget="disclose" popovertargetaction="toggle">
//         Sign In
//       </button>
//       <div popover="auto" id="disclose" className="disclosure">
//         <header>
//           <span>Sign In</span>
//           <button popovertarget="disclose" popovertargetaction="close">
//             Close
//           </button>
//         </header>
//         <div className="content">
//           <div className="actions">
//             <button>Continue with X</button>
//             <button>Continue with GitHub</button>
//           </div>
//           <div className="divide">
//             <hr />
//             <span>Or</span>
//           </div>
//           <form>
//             <input type="email" required placeholder="Email" />
//             <button>Continue</button>
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default SignIn;
