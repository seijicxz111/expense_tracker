import { Redirect } from "expo-router";
import { useSessionStore } from "@/store/session";

export default function Index() {
  const session = useSessionStore((state) => state.session);
  return <Redirect href={session ? "/(tabs)/dashboard" : "/auth"} />;
}
