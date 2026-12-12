Feature: Administration panel

  Background:
    Given I open the login page
    When I enter "admin" and "password"
    Then I should see the user page for "admin"

  Scenario: An administrator reaches each section from the main navigation
    When I open Administration from the main navigation
    Then I should be on "/admin"
    And I should see the heading "Administration"
    And the administration sidebar should link to:
      | Subjects          | /admin/subjects          |
      | Official tests    | /admin/official-tests    |
      | Moderation        | /admin/moderation        |
      | Content reports   | /admin/content-reports   |
      | Platform problems | /admin/platform-problems |
      | Badges            | /admin/badges            |
      | Users             | /admin/users             |
      | Statistics        | /admin/statistics        |

  Scenario: An administrator can open a section on a phone
    Given I use a phone screen
    When I visit "/admin"
    And I open "Subjects" from the administration sidebar
    Then I should be on "/admin/subjects"
    And I should see the heading "Subjects"
    And the administration sidebar should fit on the screen

  Scenario: Only sections with pending work show counters
    When I visit "/admin"
    Then the administration sidebar should show no pending counters
    Given there are open and closed reports about content and the platform
    When I reload the page
    Then the administration sidebar should show only these pending counters:
      | Content reports   | 2 |
      | Platform problems | 1 |
    When the last open platform problem is resolved
    And I reload the page
    Then the administration sidebar should show only these pending counters:
      | Content reports | 2 |
