import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.nio.charset.StandardCharsets;

/** Publish a complete UTF-8 checkpoint, never a file being incrementally written. */
public final class Day103SnapshotFile {
  static Path prepare(Path target,String xml)throws Exception {
    Path pending=Files.createTempFile(target.toAbsolutePath().getParent(),"d103-snapshot-",".pending");
    try { Files.write(pending,xml.getBytes(StandardCharsets.UTF_8)); return pending; }
    catch(Exception failure){Files.deleteIfExists(pending);throw failure;}
  }
  static void commit(Path pending,Path target)throws Exception {
    Files.move(pending,target,StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);
  }
  static void publish(String output,String xml)throws Exception {
    Path target=Paths.get(output),pending=prepare(target,xml);
    try {commit(pending,target);} finally {Files.deleteIfExists(pending);}
  }
}
