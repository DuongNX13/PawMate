$ErrorActionPreference='Stop'
. "$PSScriptRoot/PermissionSettingsRestore.ps1"
$pkg='com.android.settings'
$valid='<hierarchy><node package="com.android.settings"><node package="com.android.settings" text="PawMate"/><node package="com.android.settings" enabled="true" clickable="true" bounds="[8,30][300,75]" resource-id="row"><node package="com.android.settings" enabled="true" clickable="false" text="Permissions" bounds="[12,33][120,63]"/></node></node></hierarchy>'
if((Get-Day122SettingsControl ([xml]$valid) @($pkg) 'Permissions' 'PawMate').GetAttribute('resource-id') -cne 'row'){throw 'Expected clickable owning row'}
$bad=@(
 $valid.Replace('com.android.settings','com.pawmate.pawmate_mobile'),
 $valid.Replace('PawMate','Other'),
 $valid.Replace('text="Permissions"','text="Permissions summary"'),
 $valid.Replace('clickable="true"','clickable="false"'),
 $valid.Replace('bounds="[8,30][300,75]"','bounds="[8,30][8,30]"'),
 $valid.Replace('enabled="true" clickable="true"','enabled="false" clickable="true"'),
 $valid.Replace('</hierarchy>','<node package="com.pawmate.pawmate_mobile"/></hierarchy>'),
 $valid.Replace('</node></node></hierarchy>','</node><node package="com.android.settings" text="Permissions"/></node></hierarchy>')
)
foreach($fixture in $bad){
 $rejected=$false
 try{$null=Get-Day122SettingsControl ([xml]$fixture) @($pkg) 'Permissions' 'PawMate'}catch{$rejected=$true}
 if(-not $rejected){throw 'Unexpected Settings target admitted'}
}
'PASS: exact Settings target and 8 rejected alternatives'
