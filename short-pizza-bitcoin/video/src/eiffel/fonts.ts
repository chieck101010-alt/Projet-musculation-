import { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
export const useFonts = () => {
  const [ok, setOk] = useState(false);
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all([document.fonts.load("800 100px Montserrat"), document.fonts.load("900 100px Montserrat")]).then(() => { setOk(true); continueRender(h); });
  }, [h]);
  return ok;
};
