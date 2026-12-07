package com.jayco.app;
import java.io.*; 
import java.util.*;
import java.io.InputStreamReader;
class RceTestInp {
  public static void main(String[] args) throws IOException{
String cmd = "whoami";
InputStreamReader r=new InputStreamReader(System.in);
BufferedReader br=new BufferedReader(r);
System.out.println("Enter your command");
String cmd_in=br.readLine();
System.out.println("running command = "+cmd_in); 
Runtime run = Runtime.getRuntime();
Process pr = run.exec(cmd_in);
BufferedReader buf = new BufferedReader(new InputStreamReader(pr.getInputStream()));
String line = "";
while ((line=buf.readLine())!=null) {
System.out.println(line); 
}
}
}