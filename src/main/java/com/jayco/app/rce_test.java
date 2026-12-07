package com.jayco.app;
import java.io.*; 
import java.util.*;
class RceTest {
   public static void main(String[] args) throws IOException{
String cmd = "whoami";
Runtime run = Runtime.getRuntime();
Process pr = run.exec(cmd);
// Process pr = Runtime.getRuntime().exec(cmd);
//pr.waitFor();
BufferedReader buf = new BufferedReader(new InputStreamReader(pr.getInputStream()));
// InputStreamReader inp = new InputStreamReader(System.in);
String line = "";
while ((line=buf.readLine())!=null) {
System.out.println(line); 
}
buf.close();
}
}