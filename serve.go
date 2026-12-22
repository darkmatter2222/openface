package main
import("net/http"; "log"; "os"; "github.com/openface-ai/openface/pkg/seeder")
func main(){ dir,e:=os.MkdirTemp("", "openface-pr37-");if e!=nil{log.Fatal(e)};defer os.RemoveAll(dir);d,e:=seeder.NewDaemon(seeder.Config{DataDir:dir,DryRun:true});if e!=nil{log.Fatal(e)};defer d.Close();log.Fatal(http.ListenAndServe("127.0.0.1:9090",d.MetricsHandler())) }
