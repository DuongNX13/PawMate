import java.nio.file.*;
import java.nio.charset.StandardCharsets;
public final class Day103SnapshotFileTest {
 public static void main(String[] args)throws Exception {
  Path root=Files.createTempDirectory("d103-snapshot-test-"),target=root.resolve("screen.xml"),pending=null;
  try {
   Files.write(target,"old-complete".getBytes(StandardCharsets.UTF_8));
   pending=Day103SnapshotFile.prepare(target,"new-complete-Vĩ độ");
   if(args.length>0)Files.write(target,"partial".getBytes(StandardCharsets.UTF_8));
   if(!new String(Files.readAllBytes(target),StandardCharsets.UTF_8).equals("old-complete"))throw new AssertionError("Reader saw unpublished/truncated snapshot");
   Day103SnapshotFile.commit(pending,target);
   if(!new String(Files.readAllBytes(target),StandardCharsets.UTF_8).equals("new-complete-Vĩ độ"))throw new AssertionError("UTF8 snapshot mismatch");
   if(Files.exists(pending))throw new AssertionError("Pending writer remains");
   System.out.println("PASS atomic publication and UTF8");
  } finally {if(pending!=null)Files.deleteIfExists(pending);Files.deleteIfExists(target);Files.deleteIfExists(root);}
 }
}
